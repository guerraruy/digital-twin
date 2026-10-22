"""Offline synthetic rtnetlink and caller tests. Never contact Docker or sockets."""
import copy
import ipaddress
import json
from pathlib import Path
import struct
import subprocess

import pytest

from knowledge import network_attestation as net
from test_database_harness import approval  # Shared private offline authorization fixture.

FIXTURE = Path(__file__).parent / 'fixtures/network/network-none.json'


def snapshot():
    return json.loads(FIXTURE.read_text())


def tlv(kind, value):
    length = 4 + len(value)
    return struct.pack('<HH', length, kind) + value + bytes((-length) % 4)


def integer(value, size=4):
    return value.to_bytes(size, 'little')


def message(kind, sequence, payload, flags=2):
    length = 16 + len(payload)
    return struct.pack('<IHHII', length, kind, flags, sequence, 0) + payload + bytes((-length) % 4)


def network_dump(value=None):
    """Encode synthetic wire messages from the retained sanitized kernel profile."""
    value = snapshot() if value is None else value
    groups = [[] for _ in range(6)]
    for link in value['links']:
        attributes = {key: b'' for key in link['attribute_ids']}
        attributes.update({3: link['name'].encode() + b'\0', 16: integer(link['operstate'], 1),
                           33: integer(link['carrier'], 1)})
        for key, field in ((5, 'link_index'), (10, 'master'), (37, 'netnsid')):
            if link[field] is not None:
                attributes[key] = integer(link[field])
        if link['kind'] is not None:
            attributes[18] = tlv(1, link['kind'].encode() + b'\0') + tlv(2, b'')
        payload = struct.pack('<BBHiII', 0, 0, link['hardware_type'], link['index'], link['flags'], 0)
        groups[0].append(payload + b''.join(tlv(k, v) for k, v in sorted(attributes.items())))
    for addr in value['addresses']:
        attributes = {key: b'' for key in addr['attribute_ids']}
        attributes.update({int(k): ipaddress.ip_address(v).packed for k, v in addr['values'].items()})
        if 8 in attributes:
            attributes[8] = integer(addr['flags'])
        payload = struct.pack('<BBBBI', addr['family'], addr['prefixlen'], addr['flags'], addr['scope'], addr['index'])
        groups[1].append(payload + b''.join(tlv(k, v) for k, v in sorted(attributes.items())))
    for label, group_offset in (('routes', 2), ('rules', 4)):
        for record in value[label]:
            family = record['family']
            if label == 'routes':
                payload = struct.pack('<BBBBBBBBI', family, record['dst_len'], record['src_len'],
                    record['tos'], record['table'], record['protocol'], record['scope'], record['type'], record['flags'])
            else:
                payload = struct.pack('<BBBBBBBBI', family, record['dst_len'], record['src_len'],
                    record['tos'], record['table'], 0, 0, record['action'], record['flags'])
            attributes = []
            for key, val in record['attributes'].items():
                key = int(key)
                if type(val) is int:
                    raw = integer(val, 1 if key == (20 if label == 'routes' else 21) else 4)
                elif key in ((1, 2, 5, 7) if label == 'routes' else (1, 2)):
                    raw = ipaddress.ip_address(val).packed
                else:
                    raw = bytes.fromhex(val)
                attributes.append(tlv(key, raw))
            groups[group_offset + (family == 10)].append(payload + b''.join(attributes))
    result = b'DTNL1\0'
    for sequence, (kind, payloads) in enumerate(zip((16, 20, 24, 24, 32, 32), groups), 1):
        raw = b''.join(message(kind, sequence, p) for p in payloads) + message(3, sequence, bytes(4))
        result += struct.pack('<II', sequence, len(raw)) + raw
    return result


def test_complete_authoritative_profile_round_trips():
    assert net.decode(network_dump()) == snapshot()
    net.attest_network(network_dump())


@pytest.mark.parametrize('names', [[], ['gretap0'], ['erspan0'], list(net.DORMANT_LINKS)])
def test_only_explicit_observed_dormant_profiles(names):
    value = snapshot()
    value['links'] = [link for link in value['links'] if link['name'] == 'lo' or link['name'] in names]
    net.attest_network(network_dump(value))


@pytest.mark.parametrize('field,value', [
    ('name', 'eth0'), ('name', 'gretap1'), ('kind', 'ether'), ('kind', None),
    ('hardware_type', 772), ('flags', 4099), ('flags', 4162), ('flags', 69634),
    ('operstate', 6), ('operstate', 0), ('carrier', 0), ('master', 1),
    ('netnsid', 0), ('link_index', 1), ('linkinfo_attribute_ids', [1, 2, 4]),
    ('index', 1), ('index', True), ('attribute_ids', []),
])
def test_dormant_link_mismatch_rejected(field, value):
    observed = snapshot()
    observed['links'][3][field] = value
    with pytest.raises(net.NetworkAttestationError):
        net.validate_snapshot(observed)


@pytest.mark.parametrize('change', ['missing', 'duplicate', 'loopback_down', 'loopback_kind', 'incomplete', 'boolean'])
def test_missing_ambiguous_or_bad_loopback_rejected(change):
    value = snapshot()
    if change == 'missing':
        value['links'].pop(0)
    elif change == 'duplicate':
        value['links'].append(copy.deepcopy(value['links'][0]))
    elif change == 'loopback_down':
        value['links'][0]['flags'] &= ~1
    elif change == 'loopback_kind':
        value['links'][0]['kind'] = 'dummy'
    elif change == 'incomplete':
        del value['links'][0]['carrier']
    else:
        value['links'][0]['carrier'] = True
    with pytest.raises(net.NetworkAttestationError):
        net.validate_snapshot(value)


@pytest.mark.parametrize('family,address', [(2, '192.0.2.10'), (10, '2001:db8::1')])
@pytest.mark.parametrize('on_extra', [False, True])
def test_nonloopback_addresses_always_rejected(family, address, on_extra):
    value = snapshot()
    record = next(a for a in value['addresses'] if a['family'] == family)
    record['values']['1'] = address
    if on_extra:
        record['index'] = value['links'][3]['index']
    with pytest.raises(net.NetworkAttestationError, match='category=addresses'):
        net.attest_network(network_dump(value))


@pytest.mark.parametrize('change', ['default4', 'default6', 'other_destination', 'other_interface',
                                   'gateway', 'multipath', 'extra', 'missing', 'other_table', 'bad_cache'])
def test_routes_fail_closed(change):
    value = snapshot()
    record = value['routes'][-1 if change == 'default6' else 0]
    if change.startswith('default'):
        record['dst_len'] = 0
        record['attributes'].pop('1')
    elif change == 'other_destination':
        record['attributes']['1'] = '192.0.2.0'
    elif change == 'other_interface':
        record['attributes']['4'] = 2
    elif change == 'gateway':
        record['attributes']['5'] = '192.0.2.1'
    elif change == 'multipath':
        record['attributes']['9'] = ''
    elif change == 'extra':
        value['routes'].append(copy.deepcopy(record))
    elif change == 'missing':
        value['routes'].pop()
    elif change == 'other_table':
        record['attributes']['15'] = record['table'] = 254
    else:
        value['routes'][-1]['attributes']['12'] = '00'
    with pytest.raises(net.NetworkAttestationError, match='category=routes'):
        net.attest_network(network_dump(value))


@pytest.mark.parametrize('change', ['missing', 'duplicate', 'selector', 'action', 'table', 'flags'])
def test_routing_rules_fail_closed(change):
    value = snapshot()
    if change == 'missing':
        value['rules'].pop()
    elif change == 'duplicate':
        value['rules'].append(copy.deepcopy(value['rules'][0]))
    elif change == 'selector':
        value['rules'][0]['attributes']['10'] = 1
    elif change == 'action':
        value['rules'][0]['action'] = 2
    elif change == 'table':
        value['rules'][0]['table'] = value['rules'][0]['attributes']['15'] = 100
    else:
        value['rules'][0]['flags'] = 1
    with pytest.raises(net.NetworkAttestationError, match='category=rules'):
        net.attest_network(network_dump(value))


@pytest.mark.parametrize('change', ['empty', 'truncated', 'trailing', 'sequence', 'interrupted', 'filtered',
                                   'error', 'missing_done', 'bad_length', 'duplicate_attribute', 'bad_ascii'])
def test_malformed_kernel_dump_rejected(change):
    raw = bytearray(network_dump())
    if change == 'empty':
        raw = bytearray()
    elif change == 'truncated':
        raw = raw[:-1]
    elif change == 'trailing':
        raw += b'x'
    elif change == 'sequence':
        struct.pack_into('<I', raw, 6, 2)
    elif change in ('interrupted', 'filtered'):
        struct.pack_into('<H', raw, 20, 0x10 if change == 'interrupted' else 0x20)
    elif change == 'error':
        struct.pack_into('<H', raw, 18, 2)
    elif change == 'missing_done':
        size = struct.unpack_from('<I', raw, 10)[0]
        struct.pack_into('<H', raw, 14 + size - 16, 16)
    elif change == 'bad_length':
        struct.pack_into('<I', raw, 14, 15)
    elif change == 'duplicate_attribute':
        with pytest.raises(net.SnapshotError):
            net.attrs(tlv(3, b'lo\0') + tlv(3, b'lo\0'))
        return
    else:
        with pytest.raises(net.SnapshotError):
            net.text(b'\xff\0')
        return
    with pytest.raises(net.NetworkAttestationError):
        net.attest_network(bytes(raw))


@pytest.mark.parametrize('phase', ['startup', 'cleanup'])
def test_caller_uses_same_policy_and_sanitized_diagnostics(approval, phase):
    from knowledge import database_harness as db
    from test_database_harness import LifecycleProcess

    class BadNetwork(LifecycleProcess):
        def run(self, args, data):
            result = super().run(args, data)
            if '/usr/bin/perl' in args:
                value = snapshot()
                value['links'][3]['kind'] = 'PRIVATE-PASSWORD-MUST-NOT-LEAK'
                result = subprocess.CompletedProcess(args, 0, network_dump(value), b'PRIVATE STDERR')
            return result

    harness = db.Harness(approval[0], _process=BadNetwork())
    harness.preflight(); harness.create()
    # Simulate a running owned container, never start or connect to real Docker.
    if phase == 'cleanup':
        harness._process.running = harness.running = True
    with pytest.raises(net.NetworkAttestationError) as caught:
        (harness.start if phase == 'startup' else harness.cleanup)()
    text = str(caught.value)
    assert 'phase=' + phase in text and 'category=links' in text
    assert 'PRIVATE' not in text
    harness.record_failure()


def test_collector_is_fixed_read_only_and_bounded():
    assert '([18,0,16],[22,0,8],[26,2,12],[26,10,12],[34,2,12],[34,10,12])' in net.COLLECTOR
    assert 'alarm 10;' in net.COLLECTOR and '128' in net.COLLECTOR and '1048576' in net.COLLECTOR
    assert 'system(' not in net.COLLECTOR and 'exec(' not in net.COLLECTOR


@pytest.mark.parametrize('change', ['missing4', 'missing6', 'extra', 'prefix', 'scope', 'peer'])
def test_loopback_configuration_must_be_complete(change):
    value = snapshot()
    if change == 'missing4':
        value['addresses'].pop(0)
    elif change == 'missing6':
        value['addresses'].pop()
    elif change == 'extra':
        value['addresses'].append(copy.deepcopy(value['addresses'][0]))
    elif change == 'prefix':
        value['addresses'][0]['prefixlen'] = 32
    elif change == 'scope':
        value['addresses'][0]['scope'] = 0
    else:
        value['addresses'][0]['values']['1'] = '192.0.2.1'
    with pytest.raises(net.NetworkAttestationError, match='category=addresses'):
        net.attest_network(network_dump(value))


def test_auxiliary_ipv6_cache_counters_may_vary_without_changing_routes():
    value = snapshot()
    value['routes'][-1]['attributes']['12'] = '01' * 32
    net.attest_network(network_dump(value))


def test_reordered_dump_records_are_not_ambiguous():
    value = snapshot()
    for records in value.values():
        records.reverse()
    net.attest_network(network_dump(value))


def test_cli_reports_only_fixed_network_failure_categories(monkeypatch, capsys):
    from knowledge import database_harness as db
    def blocked(*args, **kwargs):
        raise net.NetworkAttestationError('routes', 'startup')
    monkeypatch.setattr(db, 'Harness', blocked)
    assert db.main(['--authorization-file', '/not-read']) == 2
    output = capsys.readouterr().out
    assert 'phase=startup' in output and 'category=routes' in output
    assert '/not-read' not in output
