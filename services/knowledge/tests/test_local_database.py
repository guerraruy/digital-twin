"""Offline local-profile tests. Fakes never establish real PostgreSQL/RLS evidence."""
from contextlib import contextmanager
from copy import deepcopy
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
from types import SimpleNamespace

import psycopg
import pytest

from knowledge import local_profile as p
from knowledge import local_harness as local
from knowledge import database_harness as db
from knowledge import database_ownership as own
from knowledge.database_target import IsolationError


@pytest.fixture
def permission(tmp_path, monkeypatch):
    for key in list(db.os.environ):
        if key.upper().startswith(('PG', 'DATABASE', 'SUPABASE', 'DOCKER', 'COMPOSE', 'DOTENV', 'POSTGRES', 'DB_', 'RAG_')) or 'DATABASE' in key.upper():
            monkeypatch.delenv(key)
    tmp_path = tmp_path.resolve(); tmp_path.chmod(0o700)
    value = dict(scope=p.SCOPE, context=db.CONTEXT, daemon_id='local-daemon-12345678',
        image_digest=p.DIGEST, host_port=55432, expires_at=(datetime.now(timezone.utc)+timedelta(minutes=50)).isoformat(),
        operations=db.OPERATIONS, synthetic_local_risk_accepted=True, docker_desktop_license_confirmed=True,
        migration_sha256={n: hashlib.sha256((db.ROOT/'supabase/migrations'/n).read_bytes()).hexdigest() for n in p.MIGRATIONS},
        test_sha256=p.bindings())
    path = tmp_path/'authorization.json'; path.write_text(json.dumps(value)); path.chmod(0o600)
    return path, value


class NoProcess:
    def run(self, *a, **kw):
        pytest.fail('No Docker calls authorized in this test')


def test_fresh_local_permission_has_no_environment_activation(permission):
    path, value = permission
    h = local.LocalHarness(path, _process=NoProcess())
    assert h.port == 55432 and h.ownership is None
    assert p.DIGEST != db.DIGEST
    assert db.PG_COMMAND[2] == 'listen_addresses=127.0.0.1'
    p.validate_permission(value)


@pytest.mark.parametrize('key,value', [('scope', 'M1-07-stage-c'), ('host_port', True), ('host_port', 543),
    ('image_digest', db.DIGEST), ('context', 'default'), ('dsn', 'PRIVATE-SENTINEL'),
    ('test_sha256', {}), ('migration_sha256', {}), ('synthetic_local_risk_accepted', False),
    ('expires_at', 'invalid'), ('daemon_id', 'https://remote')])
def test_permission_rejects_unknown_or_changed_inputs(permission, key, value):
    _, data = permission
    with pytest.raises(IsolationError):
        p.validate_permission({**data, key: value})


@pytest.mark.parametrize('key', ['PGHOST', 'PGSERVICE', 'PGPASSWORD', 'DATABASE_URL', 'DOCKER_HOST', 'RAG_LIVE'])
def test_inherited_configuration_rejected_before_transport(permission, monkeypatch, key):
    monkeypatch.setenv(key, 'PRIVATE-SENTINEL')
    with pytest.raises(IsolationError) as error:
        local.LocalHarness(permission[0], _process=NoProcess())
    assert 'PRIVATE-SENTINEL' not in str(error.value)


def intent():
    project = 'digital-twin-test-'+'a'*24
    return dict(execution_nonce='c'*64, project=project, context=db.CONTEXT,
        endpoint='unix://'+str(Path.home()/'.docker/run/docker.sock'), daemon_id='local-daemon-12345678',
        image_digest=p.DIGEST, image_id='sha256:'+'b'*64,
        labels={'digital-twin.project': project, 'digital-twin.owner': 'c'*64},
        authorization_scope=p.SCOPE, authorization_expires_at=datetime.now(timezone.utc).isoformat(),
        isolation=p.isolation(55432), created_at=datetime.now(timezone.utc).isoformat(),
        types={k:k for k in p.LocalReceipt.kinds},
        names={'container':project, 'volume':project+'-data', 'network':project+'-network'})


def network(i, running=False):
    return dict(Name=i['names']['network'], Id='d'*64, Created=i['created_at'], Labels=i['labels'],
        Driver='bridge', Scope='local', Internal=False, EnableIPv6=False, Ingress=False, Attachable=False,
        Options=p.NETWORK_OPTIONS.copy(), Containers={'e'*64:{'Name':i['project'],
            'EndpointID':'f'*64,'IPv4Address':'172.25.0.2/16','IPv6Address':''}} if running else {},
        IPAM={'Driver':'default','Config':[{'Subnet':'172.25.0.0/16'}]})


def container(i, running=True):
    binding={'5432/tcp':[{'HostIp':'127.0.0.1','HostPort':'55432'}]}
    return dict(id='e'*64, image=i['image_id'], name='/'+i['project'], labels=i['labels'],
        entrypoint=['docker-entrypoint.sh'], cmd=p.PG_COMMAND, running=running, created=i['created_at'],
        ports=binding if running else {}, networks={i['names']['network']:{'NetworkID':'d'*64 if running else '',
            'EndpointID':'f'*64 if running else '', 'IPAddress':'172.25.0.2' if running else '',
            'GlobalIPv6Address':'','IPv6Gateway':''}},
        mounts=[{'Type':'volume','Name':i['names']['volume'],'Destination':'/var/lib/postgresql/data','RW':True}],
        host=dict(NetworkMode=i['names']['network'],PortBindings=binding,Privileged=False,PublishAllPorts=False,
            Binds=None,VolumesFrom=None,Devices=[],DeviceRequests=None,ExtraHosts=None,Links=None,
            PidMode='',IpcMode='private',RestartPolicy={'Name':'no'},AutoRemove=False,CapDrop=['ALL'],
            CapAdd=db.CAPS,SecurityOpt=['no-new-privileges=true'],Memory=2147483648,NanoCpus=2000000000))


def test_strict_local_receipt_and_legacy_rejection(permission):
    i=intent(); path=permission[0].parent/('ownership-'+i['project'])/'receipt.json'
    receipt=p.LocalReceipt.create(path,i)
    try:
        p.validate_receipt(receipt.value)
        with pytest.raises(IsolationError): own.validate(receipt.value)
        receipt.update(kind='network',state='creating')
        receipt.update(kind='network',state='observed',metadata=p.validate_network(network(i),i))
    finally:
        receipt.close()
    reopened=p.LocalReceipt(path); reopened.close()


@pytest.mark.parametrize('field,value', [('Internal',True),('EnableIPv6',True),('Driver','host'),
    ('Options',{}),('Containers',{'foreign':{}}),('Labels',{})])
def test_network_refuses_external_or_foreign_paths(field,value):
    i=intent(); n=network(i); n[field]=value
    with pytest.raises(IsolationError): p.validate_network(n,i)


@pytest.mark.parametrize('ip', ['0.0.0.0','::','::1','192.168.1.1','localhost'])
def test_no_wildcard_ipv6_or_lan_publication(ip):
    i=intent(); c=container(i)
    c['host']['PortBindings']['5432/tcp'][0]['HostIp']=ip
    with pytest.raises(IsolationError): p.validate_container(c,i,'e'*64,True)


@pytest.mark.parametrize('change', ['extra-port','privileged','mount','extra-network','wrong-image','wrong-command'])
def test_container_rejects_unapproved_exposure(change):
    i=intent(); c=container(i)
    if change=='extra-port': c['ports']['80/tcp']=[]
    if change=='privileged': c['host']['Privileged']=True
    if change=='mount': c['mounts'].append({'Type':'bind','Source':'/var/run/docker.sock'})
    if change=='extra-network': c['networks']['bridge']={}
    if change=='wrong-image': c['image']='sha256:'+'0'*64
    if change=='wrong-command': c['cmd']=['sh']
    with pytest.raises(IsolationError): p.validate_container(c,i,'e'*64,True)


def test_container_exact_observations():
    i=intent()
    assert p.validate_container(container(i),i,'e'*64,True)['id']=='e'*64
    p.validate_container(container(i,False),i,'e'*64,False)
    p.validate_network(network(i,True),i,'e'*64)


class FakeConnection:
    def __init__(self, row): self.row=row; self.calls=[]; self.closed=False
    @contextmanager
    def cursor(self): yield self
    def execute(self,*args): self.calls.append(args)
    def fetchone(self): return self.row
    def close(self): self.closed=True


def factory_harness(permission,monkeypatch):
    i=intent(); directory=permission[0].parent
    passfile=directory/'indexer.pgpass'; passfile.write_text('synthetic-indexer-only'); passfile.chmod(0o600)
    h=SimpleNamespace(_authorize=lambda:permission[1],attest=lambda:None,bootstrapped=True,
        database=i['project'].replace('-','_'),project=i['project'],labels=i['labels'],port=55432,
        ownership=SimpleNamespace(path=directory/'receipt.json',value={'intent':i}))
    monkeypatch.setattr(p.sys,'platform','darwin'); monkeypatch.setattr(p.sys,'version_info',(3,14,5))
    return h


def test_connection_has_only_fixed_loopback_parameters_and_restricted_credential(permission,monkeypatch):
    h=factory_harness(permission,monkeypatch); captured={}
    connection=FakeConnection((h.database,db.IDENTITIES['indexer'],'170011',True,'0.8.7'))
    def connect(**kwargs): captured.update(kwargs); return connection
    monkeypatch.setattr(p.psycopg,'connect',connect)
    with p.host_indexer_connection(h) as actual: assert actual is connection
    assert captured['host']==captured['hostaddr']=='127.0.0.1'
    assert captured['user']==db.IDENTITIES['indexer'] and captured['require_auth']=='scram-sha-256'
    assert captured['port']==55432 and 'password' not in captured and 'conninfo' not in captured
    assert connection.calls==[(p.HOST_IDENTITY,(h.database,'c'*64)),('set role digital_twin_indexer',)]
    assert connection.closed


@pytest.mark.parametrize('row', [('production','postgres','170011',True,'0.8.7'),
    (None,None,None,False,None), ('wrong','wrong','170011',True,'0.8.7')])
def test_wrong_database_or_login_stops_and_closes(permission,monkeypatch,row):
    h=factory_harness(permission,monkeypatch); c=FakeConnection(row)
    monkeypatch.setattr(p.psycopg,'connect',lambda **kw:c)
    with pytest.raises(IsolationError):
        with p.host_indexer_connection(h): pytest.fail('Wrong database accepted')
    assert c.closed and len(c.calls)==1


@pytest.mark.parametrize('change', ['port','database','passfile'])
def test_factory_rejects_mismatch_before_connect(permission,monkeypatch,change):
    h=factory_harness(permission,monkeypatch)
    if change=='port': h.port=5432
    if change=='database': h.database='production'
    if change=='passfile': (permission[0].parent/'indexer.pgpass').chmod(0o644)
    monkeypatch.setattr(p.psycopg,'connect',lambda **kw:pytest.fail('Unexpected connection'))
    with pytest.raises(IsolationError):
        with p.host_indexer_connection(h): pass


def test_connection_errors_and_cli_are_redacted(permission,monkeypatch,capsys):
    h=factory_harness(permission,monkeypatch)
    def fail(**kw): raise psycopg.OperationalError('PRIVATE-SENTINEL')
    monkeypatch.setattr(p.psycopg,'connect',fail)
    with pytest.raises(IsolationError) as error:
        with p.host_indexer_connection(h): pass
    assert 'PRIVATE-SENTINEL' not in str(error.value)
    assert local.main(['--dsn','PRIVATE-SENTINEL'])==2
    assert 'PRIVATE-SENTINEL' not in capsys.readouterr().out


def test_run_stops_at_first_failure_and_attempts_cleanup():
    calls=[]
    class H:
        ownership=SimpleNamespace(update=lambda **kw:calls.append('record'),close=lambda:calls.append('close'))
        def preflight(self): calls.append('preflight')
        def create(self): calls.append('create'); raise IsolationError()
        def cleanup(self): calls.append('cleanup')
        def revoke_authorization(self): calls.append('revoke')
    with pytest.raises(IsolationError): local.run(H())
    assert calls==['preflight','create','cleanup','revoke','record','close']


@pytest.mark.parametrize('output', ['t', 'f'])
def test_early_vector_smoke_uses_existing_restricted_grants_and_fails_closed(monkeypatch, output):
    from knowledge.publication_integration import VECTOR_SMOKE
    h = object.__new__(local.LocalHarness)
    h.receipts = []
    calls = []
    monkeypatch.setattr(local.PublicationHarness, 'apply_migration',
                        lambda self, name: self.receipts.append(name))
    h.sql = lambda identity, sql: calls.append((identity, sql)) or output
    h.apply_migration(p.MIGRATIONS[0])
    assert not calls
    if output == 'f':
        with pytest.raises(IsolationError):
            h.apply_migration(p.MIGRATIONS[1])
        assert not hasattr(h, '_vector_smoke_receipts')
    else:
        h.apply_migration(p.MIGRATIONS[1])
        h.apply_migration(p.MIGRATIONS[2])
        assert h._vector_smoke_receipts == 3
    assert calls == [('indexer', VECTOR_SMOKE)] * (2 if output == 't' else 1)


def test_publication_membership_recursion_does_not_duplicate_vector_smoke(monkeypatch):
    h = object.__new__(local.LocalHarness)
    h.receipts = list(p.MIGRATIONS[:2])
    calls = []
    def migration(self, name):
        if not getattr(self, '_publisher_prepared', False):
            self._publisher_prepared = True
            try:
                self.apply_migration(name)
            finally:
                self._publisher_prepared = False
        else:
            self.receipts.append(name)
    monkeypatch.setattr(local.PublicationHarness, 'apply_migration', migration)
    h.sql = lambda *args: calls.append(args) or 't'
    h.apply_migration(p.MIGRATIONS[2])
    assert len(calls) == 1 and calls[0][0] == 'indexer'
    assert h.receipts == list(p.MIGRATIONS) and not h._publisher_prepared


class LifecycleProcess:
    """Observation-producing fake, with real private receipts and no subprocesses."""
    def __init__(self):
        self.calls=[]; self.i=None; self.exists=set(); self.running=False; self.bad_binding=False
    def run(self,args,data):
        import io
        import subprocess
        import tarfile
        self.calls.append(args)
        output=b''
        if args[:2]==['context','show']: output=db.CONTEXT.encode()
        elif args[:2]==['context','inspect']: output=('unix://'+str(Path.home()/'.docker/run/docker.sock')).encode()
        elif args[0]=='info': output=json.dumps(dict(id='local-daemon-12345678',os='linux',arch='amd64',system='Docker Desktop')).encode()
        elif args[0]=='version': output=b'28.5.1'
        elif args[:2]==['image','inspect']: output=json.dumps(dict(id='sha256:'+'b'*64,os='linux',arch='amd64',digests=[p.IMAGE])).encode()
        elif args[:2]==['network','create']:
            project=args[-1].removesuffix('-network'); self.i=intent()
            self.i.update(project=project,labels=dict(args[j+1].split('=',1) for j,x in enumerate(args) if x=='--label'))
            self.i['names']=dict(container=project,volume=project+'-data',network=project+'-network')
            self.exists.add('network'); output=('d'*64).encode()
        elif args[:2]==['network','inspect']: output=json.dumps([network(self.i,self.running)]).encode()
        elif args[:2]==['volume','create']: self.exists.add('volume'); output=args[-1].encode()
        elif args[:2]==['volume','inspect']:
            output=json.dumps(dict(name=self.i['names']['volume'],labels=self.i['labels'],driver='local',options=None,
                created=self.i['created_at'],scope='local',mountpoint='/var/lib/docker/volumes/'+self.i['names']['volume']+'/_data')).encode()
        elif args[0]=='create': self.exists.add('container'); output=('e'*64).encode()
        elif args[0]=='inspect':
            c=container(self.i,self.running)
            if self.bad_binding: c['host']['PortBindings']['5432/tcp'][0]['HostIp']='0.0.0.0'
            output=json.dumps(c).encode()
        elif len(args)>1 and args[1]=='ls':
            kind=args[0]
            if '--filter' in args and args[args.index('--filter')+1].startswith('label='): output=b''
            elif kind=='container' and 'container' in self.exists:
                output=(('e'*64 if args[-1]=='{{.ID}}' else 'e'*64+' '+self.i['project'] if '{{.ID}}' in args[-1] else self.i['project'])).encode()
            elif kind=='volume' and kind in self.exists: output=self.i['names']['volume'].encode()
            elif kind=='network' and kind in self.exists: output=('d'*64+' '+self.i['names']['network'] if '{{.ID}}' in args[-1] else self.i['names']['network']).encode()
        elif args[0]=='cp' and args[-1]=='-':
            stream=io.BytesIO()
            with tarfile.open(fileobj=stream,mode='w') as tar:
                item=tarfile.TarInfo('passwd'); raw=b'postgres:x:999:999:Postgres:/var/lib/postgresql:/bin/bash\n'
                item.size=len(raw); tar.addfile(item,io.BytesIO(raw))
            output=stream.getvalue()
        elif args[0]=='cp':
            with tarfile.open(fileobj=io.BytesIO(data)) as tar:
                assert all(m.uid==999 and m.mode in (0o600,0o700) for m in tar)
        elif args[0]=='start': self.running=True
        elif args[0]=='stop': self.running=False
        elif args[0]=='rm': self.exists.remove('container')
        elif args[:2] in (['volume','rm'],['network','rm']): self.exists.remove(args[0])
        elif args[0]=='exec' and '/usr/bin/stat' in args: output=b'999:700:directory\n999:600:regular file\n999:600:regular file\n999:700:directory\n'
        elif args[0]=='exec' and '/usr/bin/pg_isready' in args: pass
        else: raise AssertionError('Unexpected fake command: '+str(args[:2]))
        return subprocess.CompletedProcess(args,0,output,b'')


def test_owned_local_lifecycle_uses_one_private_bridge_and_exact_binding(permission,monkeypatch):
    monkeypatch.setattr(p,'host_listener',lambda port:None)
    process=LifecycleProcess(); h=local.LocalHarness(permission[0],_process=process)
    h.preflight(); h.create(); h.start(); h.cleanup(); h.revoke_authorization()
    assert process.exists==set()
    assert all(r['state']=='removed' for r in h.ownership.value['resources'].values())
    h.ownership.close()
    create=next(c for c in process.calls if c[0]=='create')
    assert create[create.index('--publish')+1]=='127.0.0.1:55432:5432'
    assert '--pull=never' in create and p.IMAGE in create
    assert '--internal' not in next(c for c in process.calls if c[:2]==['network','create'])
    assert not permission[0].exists()
    assert not any(x in ('pull','prune','build','--force','--privileged') for c in process.calls for x in c)
    assert not any('password' in x and 'POSTGRES_PASSWORD_FILE' not in x and x not in ('/run/digital-twin/password',) for c in process.calls for x in c if x.startswith('--password'))


def test_tampered_binding_blocks_cleanup_without_deletion(permission):
    process=LifecycleProcess(); h=local.LocalHarness(permission[0],_process=process)
    h.preflight(); h.create(); process.bad_binding=True
    before=len(process.calls)
    with pytest.raises(IsolationError): h.cleanup()
    assert not any(c[0] in ('rm','stop') or c[:2] in (['volume','rm'],['network','rm']) for c in process.calls[before:])
    h.ownership.close()
    with pytest.raises(IsolationError): local.LocalHarness(permission[0],_process=NoProcess())


@pytest.mark.parametrize('version', ['27.5.1','20.10.0','unknown'])
def test_old_engine_cannot_expose_localhost(permission,version):
    process=LifecycleProcess(); original=process.run
    def run(args,data):
        result=original(args,data)
        if args[0]=='version': result.stdout=version.encode()
        return result
    process.run=run
    h=local.LocalHarness(permission[0],_process=process)
    with pytest.raises(IsolationError): h.preflight()
    assert not any(c[0]=='create' for c in process.calls)


def test_cleanup_only_cannot_execute_sql_or_create_resources():
    h=object.__new__(local.LocalHarness); h._cleanup_only=True
    with pytest.raises(IsolationError): h.sql('admin','select 1')
    for args in [('create',),('network','create'),('start',),('exec','container','/usr/bin/psql')]:
        with pytest.raises(IsolationError): h._call(*args)


@pytest.mark.parametrize('address,family', [('0.0.0.0:55432','IPv4'),('*:55432','IPv4'),
    ('[::1]:55432','IPv6'),('127.0.0.1:5432','IPv4'),('192.168.1.1:55432','IPv4')])
def test_independent_host_listener_rejects_other_interfaces(address,family):
    with pytest.raises(IsolationError):
        p.validate_listener(f'p123\nf12\nt{family}\nPTCP\nn{address}\n'.encode(),55432)


def test_independent_host_listener_requires_exact_complete_records():
    good=b'p123\nf12\ntIPv4\nPTCP\nn127.0.0.1:55432\n'
    p.validate_listener(good,55432)
    for bad in (b'',good+b'f13\ntIPv6\nPTCP\nn[::]:55432\n',good.replace(b'PTCP\n',b'')):
        with pytest.raises(IsolationError): p.validate_listener(bad,55432)


def test_host_listener_command_is_fixed_and_does_not_inherit_environment(monkeypatch):
    import subprocess
    captured={}
    def run(args,**kwargs):
        captured.update(args=args,**kwargs)
        return subprocess.CompletedProcess(args,0,b'p123\nf12\ntIPv4\nPTCP\nn127.0.0.1:55432\n',b'')
    monkeypatch.setattr(p.subprocess,'run',run)
    p.host_listener(55432)
    assert captured['args']==['/usr/sbin/lsof','-nP','-a','-iTCP:55432','-sTCP:LISTEN','-FfnPt']
    assert captured['env']=={'PATH':'/usr/bin:/bin','LANG':'C'}
    assert captured['timeout']==5 and 'shell' not in captured


def test_cleanup_failure_is_durable_and_never_reported_as_success(permission):
    process=LifecycleProcess(); h=local.LocalHarness(permission[0],_process=process)
    h.preflight(); h.create()
    original=process.run
    def fail(args,data):
        if args[0]=='rm': raise IsolationError()
        return original(args,data)
    process.run=fail
    with pytest.raises(IsolationError): h.cleanup()
    assert h.ownership.value['resources']['container']['state']=='removing'
    assert 'container' in process.exists and permission[0].exists()
    h.ownership.close()
    with pytest.raises(IsolationError): local.LocalHarness(permission[0],_process=NoProcess())


def test_separate_cleanup_permission_can_remove_only_receipt_bound_resources(permission,monkeypatch):
    process=LifecycleProcess(); h=local.LocalHarness(permission[0],_process=process)
    h.preflight(); h.create(); receipt=h.ownership
    value={**permission[1], 'scope':p.CLEANUP_SCOPE,'operations':['cleanup'],
        'receipt_path':str(receipt.path),'intent_sha256':receipt.value['intent_sha256'],
        'resources':{k:r['metadata']['name' if k=='volume' else 'id'] for k,r in receipt.value['resources'].items()}}
    receipt.close()
    permission[0].write_text(json.dumps(value))
    monkeypatch.setattr(db,'Process',lambda:process)
    local.recover(permission[0])
    assert process.exists==set() and not permission[0].exists()
    reopened=p.LocalReceipt(receipt.path)
    assert all(r['state']=='removed' for r in reopened.value['resources'].values())
    reopened.close()


@pytest.mark.parametrize('options', [dict(p.NETWORK_OPTIONS), {**p.NETWORK_OPTIONS,'com.docker.network.enable_ipv4':'true'}])
def test_only_documented_ipv4_option_is_accepted(options):
    i=intent(); value=network(i); value['Options']=options
    p.validate_network(value,i)


@pytest.mark.parametrize('key,value', [('com.docker.network.enable_ipv4','false'),
    ('com.docker.network.enable_ipv4',True),('com.docker.network.enable_ipv6','true'),
    ('com.docker.network.bridge.trusted_host_interfaces','eth0'),
    ('com.docker.network.bridge.gateway_mode_ipv4','routed'),
    ('com.docker.network.bridge.host_binding_ipv4','0.0.0.0'),('unknown','true')])
def test_ipv4_correction_does_not_allow_unsafe_options(key,value):
    i=intent(); n=network(i); n['Options']={**p.NETWORK_OPTIONS,key:value}
    with pytest.raises(IsolationError): p.validate_network(n,i)


def network_only_harness(permission,monkeypatch,*,malformed=False):
    process=LifecycleProcess(); original=process.run
    def run(args,data):
        import json
        response=original(args,data)
        if malformed and args[:2]==['network','inspect']:
            value,=json.loads(response.stdout);value['Options']['unknown']='true'
            response.stdout=json.dumps([value]).encode()
        return response
    process.run=run
    h=local.LocalHarness(permission[0],_process=process);h.preflight()
    return h,process


def test_configuration_failure_keeps_durable_identity_and_allows_empty_cleanup(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch,malformed=True)
    with pytest.raises(IsolationError):h.create()
    assert p.recorded_network_id(h.ownership)=='d'*64
    assert h.ownership.value['resources']['network']['metadata']['id']=='d'*64
    assert not any(c[0]=='create' for c in process.calls)
    h.cleanup();assert process.exists==set();h.ownership.close()


def test_interrupt_after_create_ack_can_recover_without_configuration_trust(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch)
    original=h._network_check
    def interrupted():raise KeyboardInterrupt()
    h._network_check=interrupted
    with pytest.raises(KeyboardInterrupt):h.create()
    assert p.recorded_network_id(h.ownership)=='d'*64
    assert h.ownership.value['resources']['network']['state']=='creating'
    h._network_check=original
    path=h.ownership.path;h.ownership.close();h.ownership=p.LocalReceipt(path)
    h.cleanup();assert process.exists==set();h.ownership.close()


@pytest.mark.parametrize('failure', ['missing','corrupt'])
def test_incomplete_creation_identity_never_adopts_existing_network(permission,monkeypatch,failure):
    h,process=network_only_harness(permission,monkeypatch)
    def fail():raise IsolationError()
    h._network_check=fail
    with pytest.raises(IsolationError):h.create()
    path=h.ownership.path.parent/'network-created.json'
    if failure=='missing':path.unlink()
    else:path.write_text('{}')
    with pytest.raises(IsolationError):h.cleanup()
    assert process.exists=={'network'}
    assert not any(c[:2]==['network','rm'] for c in process.calls)
    h.ownership.close()


def test_foreign_endpoint_blocks_cleanup_after_configuration_failure(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch,malformed=True)
    with pytest.raises(IsolationError):h.create()
    original=process.run
    def with_peer(args,data):
        response=original(args,data)
        if args[:2]==['network','inspect']:
            value,=json.loads(response.stdout);value['Containers']={'foreign':{}}
            response.stdout=json.dumps([value]).encode()
        return response
    process.run=with_peer
    with pytest.raises(IsolationError):h.cleanup()
    assert process.exists=={'network'}
    h.ownership.close()


def test_failed_network_removal_can_recover_with_recorded_identity(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch,malformed=True)
    with pytest.raises(IsolationError):h.create()
    original=process.run
    def fail(args,data):
        if args[:2]==['network','rm']:raise IsolationError()
        return original(args,data)
    process.run=fail
    with pytest.raises(IsolationError):h.cleanup()
    assert h.ownership.value['resources']['network']['state']=='removing'
    process.run=original;path=h.ownership.path;h.ownership.close();h.ownership=p.LocalReceipt(path)
    h.cleanup();assert process.exists==set();h.ownership.close()


def test_cleanup_only_authorization_binds_ack_before_metadata_recording(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch)
    def interrupted():raise KeyboardInterrupt()
    h._network_check=interrupted
    with pytest.raises(KeyboardInterrupt):h.create()
    receipt=h.ownership
    value={**permission[1], 'scope':p.CLEANUP_SCOPE,'operations':['cleanup'],
        'receipt_path':str(receipt.path),'intent_sha256':receipt.value['intent_sha256'],
        'resources':{'container':None,'volume':None,'network':p.recorded_network_id(receipt)}}
    receipt.close();permission[0].write_text(json.dumps(value))
    monkeypatch.setattr(db,'Process',lambda:process)
    local.recover(permission[0])
    assert not process.exists and not permission[0].exists()


def test_interrupted_network_removal_reconciles_absence_without_second_delete(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch,malformed=True)
    with pytest.raises(IsolationError):h.create()
    original=process.run
    def lost_response(args,data):
        response=original(args,data)
        if args[:2]==['network','rm']:raise IsolationError()
        return response
    process.run=lost_response
    with pytest.raises(IsolationError):h.cleanup()
    assert h.ownership.value['resources']['network']['state']=='removing' and not process.exists
    process.run=original
    count=sum(c[:2]==['network','rm'] for c in process.calls)
    h.cleanup()
    assert h.ownership.value['resources']['network']['state']=='removed'
    assert sum(c[:2]==['network','rm'] for c in process.calls)==count
    h.ownership.close()


def test_malformed_network_inventory_cannot_confirm_removal(permission,monkeypatch):
    h,process=network_only_harness(permission,monkeypatch,malformed=True)
    with pytest.raises(IsolationError):h.create()
    h.ownership.update(kind='network',state='removing')
    original=process.run
    def malformed(args,data):
        response=original(args,data)
        if args[:2]==['network','ls'] and args[-1]=='{{.ID}} {{.Name}}':response.stdout=b'incomplete\n'
        return response
    process.run=malformed
    with pytest.raises(IsolationError):h.cleanup()
    assert h.ownership.value['resources']['network']['state']=='removing'
    assert process.exists=={'network'}
    h.ownership.close()


@pytest.mark.parametrize('identity', ['', 'd'*64, None])
def test_stopped_configuration_does_not_require_runtime_identity(identity):
    i=intent(); c=container(i,False)
    if identity is None:c['networks']={}
    else:c['networks'][i['names']['network']]['NetworkID']=identity
    p.validate_container(c,i,'e'*64,False)
    p.validate_attachment(c,network(i),i,False)


def test_running_attachment_matches_independent_endpoint():
    i=intent();c=container(i)
    p.validate_container(c,i,'e'*64,True)
    p.validate_attachment(c,network(i,True),i,True)


@pytest.mark.parametrize('field,value', [('NetworkID',''),('NetworkID','0'*64),('NetworkID',None),
    ('EndpointID',''),('IPAddress',''),('IPAddress','172.25.0.3'),
    ('GlobalIPv6Address','::1'),('IPv6Gateway','::1')])
def test_running_attachment_rejects_missing_or_contradictory_fields(field,value):
    i=intent();c=container(i);c['networks'][i['names']['network']][field]=value
    with pytest.raises(IsolationError):p.validate_attachment(c,network(i,True),i,True)


@pytest.mark.parametrize('change', ['missing-network','wrong-network','missing-endpoint','wrong-endpoint','wrong-address','wrong-name','foreign-peer'])
def test_independent_runtime_attachment_is_mandatory(change):
    i=intent();c=container(i);n=network(i,True)
    if change=='missing-network':c['networks']={}
    if change=='wrong-network':c['networks']={'bridge':c['networks'][i['names']['network']]}
    if change=='missing-endpoint':n['Containers']={}
    if change=='wrong-endpoint':n['Containers']['e'*64]['EndpointID']='0'*64
    if change=='wrong-address':n['Containers']['e'*64]['IPv4Address']='172.25.0.3/16'
    if change=='wrong-name':n['Containers']['e'*64]['Name']='foreign'
    if change=='foreign-peer':n['Containers']['foreign']={}
    with pytest.raises(IsolationError):p.validate_attachment(c,n,i,True)


@pytest.mark.parametrize('field,value', [('NetworkID','0'*64),('EndpointID','f'*64),('IPAddress','172.25.0.2'),('Gateway','172.25.0.1')])
def test_stopped_state_is_not_blanket_exception_for_attachment(field,value):
    i=intent();c=container(i,False);c['networks'][i['names']['network']][field]=value
    with pytest.raises(IsolationError):p.validate_attachment(c,network(i),i,False)


@pytest.mark.parametrize('change', ['wildcard','ipv6','ownership','configuration'])
def test_lifecycle_correction_preserves_existing_container_guards(change):
    i=intent();c=container(i,False)
    if change=='wildcard':c['host']['PortBindings']['5432/tcp'][0]['HostIp']='0.0.0.0'
    if change=='ipv6':c['host']['PortBindings']['5432/tcp'][0]['HostIp']='::'
    if change=='ownership':c['labels']={}
    if change=='configuration':c['host']['NetworkMode']='bridge'
    with pytest.raises(IsolationError):p.validate_container(c,i,'e'*64,False)


def test_cleanup_with_faithful_stopped_endpoint_metadata(permission,monkeypatch):
    process=LifecycleProcess();h=local.LocalHarness(permission[0],_process=process)
    h.preflight();h.create()
    h.attest()
    original=process.run
    def bad(args,data):
        result=original(args,data)
        if args[0]=='inspect':
            value=json.loads(result.stdout);value['networks'][h.network]['NetworkID']='0'*64
            result.stdout=json.dumps(value).encode()
        return result
    process.run=bad
    with pytest.raises(IsolationError):h.attest()
    process.run=original
    h.cleanup();assert not process.exists;h.ownership.close()
