"""Linux rtnetlink read-only dump decoder, no I/O or socket creation."""
import ipaddress
import struct

from .database_target import IsolationError

class NetworkAttestationError(IsolationError):
    """Only fixed diagnostic categories; never include raw observations or stderr."""
    PROPERTIES = {
        'incomplete': 'complete kernel link/address/route/rule dumps',
        'links': 'loopback and explicitly observed dormant kernel link profiles',
        'addresses': 'only the two configured loopback addresses',
        'routes': 'only the four observed local loopback routes',
        'rules': 'only the five default kernel routing rules',
        'collector': 'successful bounded read-only kernel collector',
    }

    def __init__(self, category='incomplete', phase='runtime'):
        self.category = category if category in self.PROPERTIES else 'incomplete'
        self.phase = phase if phase in ('startup', 'cleanup', 'runtime') else 'runtime'
        ValueError.__init__(self, self.diagnostic())

    def diagnostic(self):
        return (f'network: phase={self.phase}; category={self.category}; '
                f'expected={self.PROPERTIES[self.category]}; observed=missing or incompatible metadata')


class SnapshotError(NetworkAttestationError):
    def __init__(self, *_ignored):
        super().__init__('incomplete')

def need(condition):
    if not condition:raise SnapshotError('network: malformed or incomplete observation')

def attrs(raw):
    result={};offset=0
    while offset<len(raw):
        need(len(raw)-offset>=4)
        length,kind=struct.unpack_from('<HH',raw,offset)
        need(length>=4 and offset+length<=len(raw))
        need(not kind & 0x4000)  # Reject unhandled network-byte-order attributes.
        kind&=0x3fff
        need(kind not in result)
        result[kind]=raw[offset+4:offset+length]
        offset+=(length+3)&~3
    need(offset==len(raw))
    return result

def number(raw,size=4):
    need(len(raw)==size)
    return int.from_bytes(raw,'little')

def text(raw):
    need(bool(raw) and raw[-1]==0 and b'\0' not in raw[:-1])
    try:
        return raw[:-1].decode('ascii')
    except UnicodeDecodeError:
        raise SnapshotError() from None

def address(raw,family):
    need(family in (2,10) and len(raw)==(4 if family==2 else 16))
    return str(ipaddress.ip_address(raw))

def decode(blob):
    need(type(blob) is bytes and blob[:6]==b'DTNL1\0' and len(blob)<8*1048576)
    offset=6;groups=[]
    for seq,expected in enumerate((16,20,24,24,32,32),1):
        need(offset+8<=len(blob));got,length=struct.unpack_from('<II',blob,offset);offset+=8
        need(got==seq and 0<length<=1048576 and offset+length<=len(blob))
        raw=blob[offset:offset+length];offset+=length;messages=[];pos=0;done=False
        while pos<len(raw):
            need(pos+16<=len(raw))
            size,kind,flags,sequence,pid=struct.unpack_from('<IHHII',raw,pos)
            need(size>=16 and pos+size<=len(raw) and sequence==seq and not flags&0x30 and not done)
            payload=raw[pos+16:pos+size]
            if kind==3:
                need(len(payload)>=4 and int.from_bytes(payload[:4],'little',signed=True)==0);done=True
            else:
                need(kind==expected);messages.append(payload)
            pos+=(size+3)&~3
        need(done and pos==len(raw));groups.append(messages)
    need(offset==len(blob))
    result={'links':[],'addresses':[],'routes':[],'rules':[]}
    for raw in groups[0]:
        need(len(raw)>=16)
        family,pad,hardware,index,flags,change=struct.unpack_from('<BBHiII',raw)
        need(family == 0 and pad == 0 and index > 0)
        a=attrs(raw[16:]);need(3 in a and 16 in a and 33 in a)
        info=attrs(a[18]) if 18 in a else {}
        result['links'].append({'index':index,'name':text(a[3]),'hardware_type':hardware,'flags':flags,
            'operstate':number(a[16],1),'carrier':number(a[33],1),
            'kind':text(info[1]) if 1 in info else None,'master':number(a[10]) if 10 in a else None,
            'link_index':number(a[5]) if 5 in a else None,'netnsid':number(a[37]) if 37 in a else None,
            'attribute_ids':sorted(a),'linkinfo_attribute_ids':sorted(info)})
    for raw in groups[1]:
        need(len(raw)>=8);family,prefix,flags,scope,index=struct.unpack_from('<BBBBI',raw)
        a=attrs(raw[8:]);need(family in (2,10) and (1 in a or 2 in a))
        values={str(k):address(v,family) for k,v in a.items() if k in (1,2,4,5,7)}
        result['addresses'].append({'family':family,'prefixlen':prefix,'flags':number(a[8]) if 8 in a else flags,
            'scope':scope,'index':index,'values':values,'attribute_ids':sorted(a)})
    for group,expected_family in ((groups[2],2),(groups[3],10)):
        for raw in group:
            need(len(raw)>=12)
            family,dst_len,src_len,tos,table,protocol,scope,kind,flags=struct.unpack_from('<BBBBBBBBI',raw)
            need(family==expected_family)
            a=attrs(raw[12:]);values={}
            for key,value in a.items():
                if key in (1,2,5,7):values[str(key)]=address(value,family)
                elif key in (3,4,6,15):values[str(key)]=number(value)
                elif key==20:values[str(key)]=number(value,1)
                else:values[str(key)]=value.hex()
            result['routes'].append({'family':family,'dst_len':dst_len,'src_len':src_len,'tos':tos,
                'table':number(a[15]) if 15 in a else table,'protocol':protocol,'scope':scope,
                'type':kind,'flags':flags,'attributes':values})
    for group,expected_family in ((groups[4],2),(groups[5],10)):
        for raw in group:
            need(len(raw)>=12)
            family,dst_len,src_len,tos,table,res1,res2,action,flags=struct.unpack_from('<BBBBBBBBI',raw)
            need(family==expected_family and res1==0 and res2==0)
            a=attrs(raw[12:]);values={}
            for key,value in a.items():
                if key in (1,2):values[str(key)]=address(value,family)
                elif key in (3,17):values[str(key)]=text(value)
                elif key in (4,6,10,13,14,15,16):values[str(key)]=number(value)
                elif key==21:values[str(key)]=number(value,1)
                else:values[str(key)]=value.hex()
            result['rules'].append({'family':family,'dst_len':dst_len,'src_len':src_len,'tos':tos,
                'table':number(a[15]) if 15 in a else table,'action':action,'flags':flags,'attributes':values})
    return result


# Fixed Linux/amd64 RTM_GET dumps; existing image Perl only. No shell or SQL.
COLLECTOR = r'''
use strict;
use warnings;
# Linux/amd64 UAPI: AF_NETLINK=16, SOCK_RAW=3, NETLINK_ROUTE=0.
# Read-only RTM_GET dumps only. No shell, file writes or PostgreSQL invocation.
alarm 10;
socket(my $s, 16, 3, 0) or die "probe: netlink unavailable\n";
bind($s, pack('SSLL',16,0,0,0)) or die "probe: bind failed\n";
my (undef,undef,$port,undef)=unpack('SSLL',getsockname($s));
binmode STDOUT;
my @queries=([18,0,16],[22,0,8],[26,2,12],[26,10,12],[34,2,12],[34,10,12]);
print "DTNL1\0";
my $seq=0;
for my $q (@queries) {
    ++$seq;
    my ($type,$family,$size)=@$q;
    my $body=pack('C',$family).("\0" x ($size-1));
    my $request=pack('LSSLL',16+$size,$type,0x301,$seq,$port).$body;
    send($s,$request,0,pack('SSLL',16,0,0,0)) == length($request) or die "probe: send failed\n";
    my $out=''; my $done=0; my $count=0;
    while (!$done) {
        ++$count <= 128 or die "probe: dump bound\n";
        my $peer=recv($s,my $raw,1048576,0);
        defined($peer) && length($raw)<1048576 or die "probe: receive failed\n";
        my ($af,undef,$sender,$groups)=unpack('SSLL',$peer);
        $af==16 && $sender==0 && $groups==0 or die "probe: sender mismatch\n";
        my $pos=0;
        while ($pos<length($raw)) {
            length($raw)-$pos>=16 or die "probe: truncated header\n";
            my ($len,$kind,$flags,$sequence,$pid)=unpack('LSSLL',substr($raw,$pos,16));
            $len>=16 && $pos+$len<=length($raw) && $sequence==$seq && ($pid==0 || $pid==$port) or die "probe: invalid header\n";
            !($flags & 0x10) && !($flags & 0x20) or die "probe: incomplete dump\n";
            $kind!=2 && $kind!=4 or die "probe: kernel dump error\n";
            if ($kind==3) {
                $len>=20 && unpack('l',substr($raw,$pos+16,4))==0 or die "probe: incomplete done\n";
                $done=1;
            } else {
                $kind==$type-2 or die "probe: unexpected message\n";
            }
            $out.=substr($raw,$pos,$len).("\0" x ((4-$len%4)%4));
            length($out)<=1048576 or die "probe: output bound\n";
            $pos+=($len+3)&~3;
        }
    }
    print pack('LL',$seq,length($out)),$out;
}
close $s;
alarm 0;
'''


# Exact kernel kinds and dormant profiles measured in the D71 isolated probe.
# Carrier=1 is observed on these virtual defaults despite DOWN and no UP,
# RUNNING or LOWER_UP flags. It alone does not imply operational connectivity.
DORMANT_LINKS = {
    'tunl0': ('ipip', 768, 128),
    'gre0': ('gre', 778, 128),
    'gretap0': ('gretap', 1, 4098),
    'erspan0': ('erspan', 1, 4098),
    'ip_vti0': ('vti', 768, 128),
    'ip6_vti0': ('vti6', 769, 128),
    'sit0': ('sit', 776, 128),
    'ip6tnl0': ('ip6tnl', 769, 128),
    'ip6gre0': ('ip6gre', 823, 128),
}
LINK_FIELDS = {'index', 'name', 'hardware_type', 'flags', 'operstate', 'carrier',
               'kind', 'master', 'link_index', 'netnsid', 'attribute_ids', 'linkinfo_attribute_ids'}


def require(value, category):
    if not value:
        raise NetworkAttestationError(category)


def attribute_ids(value):
    return (type(value) is list and all(type(n) is int and 0 < n < 16384 for n in value)
            and value == sorted(set(value)))


def expected_addresses(index):
    return [
        {'family': 2, 'prefixlen': 8, 'flags': 128, 'scope': 254, 'index': index,
         'values': {'1': '127.0.0.1', '2': '127.0.0.1'}, 'attribute_ids': [1, 2, 3, 6, 8]},
        {'family': 10, 'prefixlen': 128, 'flags': 128, 'scope': 254, 'index': index,
         'values': {'1': '::1'}, 'attribute_ids': [1, 6, 8, 11]},
    ]


def expected_routes(index):
    result = []
    for family, prefix, destination, scope, kind in (
        (2, 8, '127.0.0.0', 254, 2), (2, 32, '127.0.0.1', 254, 2),
        (2, 32, '127.255.255.255', 253, 3), (10, 128, '::1', 0, 2),
    ):
        attributes = {'15': 255, '1': destination, '4': index}
        if family == 2:
            attributes['7'] = '127.0.0.1'
        else:
            attributes.update({'6': 0, '20': 0})
        result.append({'family': family, 'dst_len': prefix, 'src_len': 0, 'tos': 0,
                       'table': 255, 'protocol': 2, 'scope': scope, 'type': kind,
                       'flags': 0, 'attributes': attributes})
    return result


def expected_rules():
    result = []
    for family, table, priority in ((2, 255, 0), (2, 254, 32766), (2, 253, 32767),
                                    (10, 255, 0), (10, 254, 32766)):
        attributes = {'15': table, '14': 4294967295, '21': 2}
        if priority:
            attributes['6'] = priority
        result.append({'family': family, 'dst_len': 0, 'src_len': 0, 'tos': 0,
                       'table': table, 'action': 1, 'flags': 0, 'attributes': attributes})
    return result


def same_records(actual, expected, category):
    # Matching consumes records, rejecting duplicates without depending on dump order.
    require(type(actual) is list and len(actual) == len(expected), category)
    remaining = expected.copy()
    for record in actual:
        require(record in remaining, category)
        remaining.remove(record)


def validate_snapshot(snapshot):
    """Fail closed to the D71 kernel profile, never to arbitrary down interfaces.

    Docker none-mode, attachments, mounts, privileges and receipt identity remain
    independently checked by the caller. This is only the in-container predicate.
    """
    require(type(snapshot) is dict and set(snapshot) == {'links', 'addresses', 'routes', 'rules'}, 'incomplete')
    # Python booleans compare equal to integers; reject them throughout observations.
    def typed(value):
        if type(value) is dict:
            return all(type(k) is str and typed(v) for k, v in value.items())
        if type(value) is list:
            return all(typed(v) for v in value)
        return value is None or type(value) in (str, int)
    require(typed(snapshot), 'incomplete')
    links = snapshot['links']
    require(type(links) is list and 1 <= len(links) <= 10, 'links')
    names, indexes = set(), set()
    loopback = None
    for link in links:
        require(type(link) is dict and set(link) == LINK_FIELDS, 'links')
        name, index = link['name'], link['index']
        require(type(name) is str and name not in names and type(index) is int
                and 0 < index < 2**31 and index not in indexes, 'links')
        names.add(name); indexes.add(index)
        require(attribute_ids(link['attribute_ids']) and {3, 16, 33} <= set(link['attribute_ids'])
                and attribute_ids(link['linkinfo_attribute_ids']), 'links')
        require(link['master'] is None and link['netnsid'] is None, 'links')
        if name == 'lo':
            require((link['kind'], link['hardware_type'], link['flags'], link['operstate'],
                     link['carrier'], link['link_index'], link['linkinfo_attribute_ids'])
                    == (None, 772, 65609, 0, 1, None, []), 'links')
            loopback = index
        else:
            require(name in DORMANT_LINKS, 'links')
            require((link['kind'], link['hardware_type'], link['flags']) == DORMANT_LINKS[name]
                    and link['operstate'] == 2 and link['carrier'] == 1
                    and link['link_index'] == 0 and link['linkinfo_attribute_ids'] == [1, 2], 'links')
    require(loopback is not None, 'links')
    same_records(snapshot['addresses'], expected_addresses(loopback), 'addresses')
    require(type(snapshot['routes']) is list, 'routes')
    routes = []
    for route in snapshot['routes']:
        require(type(route) is dict and type(route.get('attributes')) is dict, 'routes')
        record = {**route, 'attributes': dict(route['attributes'])}
        # IPv6 cache counters/timestamps are auxiliary and can vary between dumps.
        cache = record['attributes'].pop('12', None)
        if record.get('family') == 10:
            require(type(cache) is str and len(cache) == 64
                    and all(c in '0123456789abcdef' for c in cache), 'routes')
        else:
            require(cache is None, 'routes')
        routes.append(record)
    same_records(routes, expected_routes(loopback), 'routes')
    same_records(snapshot['rules'], expected_rules(), 'rules')


def attest_network(raw, phase='runtime'):
    """Convert malformed/unavailable evidence to fixed, sanitized diagnostics."""
    try:
        validate_snapshot(decode(raw))
    except NetworkAttestationError as error:
        raise NetworkAttestationError(error.category, phase) from None
    except (ValueError, TypeError, KeyError, struct.error, OverflowError):
        raise NetworkAttestationError('incomplete', phase) from None
