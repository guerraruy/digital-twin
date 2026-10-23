"""Private, one-use PGPASSFILE handoff for the existing local administrator backup.

No role/grant changes, shell interpolation, password arguments or inherited PG*
configuration. Only the fixed, independently attested persistent target is used.
"""
from contextlib import contextmanager
import json
import re

from .database_target import IsolationError

HOST = '127.0.0.1'
HOST_PORT = '55474'
CONTAINER_PORT = '5432'
DATABASE = 'digital_twin_corpus'
BACKUP_USER = 'postgres'
PATH_PATTERN = r'/dev/shm/digital-twin-m1-08-backup-[A-Za-z0-9_]{12}\.pgpass'


class BackupCredentialError(IsolationError):
    """Fixed safe errors only; never attach credential input or native stderr."""


def escape_field(value):
    if not isinstance(value, str) or not value or any(c in value for c in '\r\n\0'):
        raise BackupCredentialError()
    return value.replace('\\', '\\\\').replace(':', '\\:')


def decode_admin_password(raw):
    """Accept exactly the authorized host-side entry, including pgpass escapes."""
    try:
        text = raw.decode('utf-8')
    except (AttributeError, UnicodeDecodeError):
        raise BackupCredentialError() from None
    lines = [line for line in text.splitlines() if line and not line.startswith('#')]
    if len(lines) != 1 or '\0' in text:
        raise BackupCredentialError()
    fields, field, escaped = [], '', False
    for char in lines[0]:
        if escaped:
            field += char
            escaped = False
        elif char == '\\':
            escaped = True
        elif char == ':':
            fields.append(field)
            field = ''
        else:
            field += char
    fields.append(field)
    if (escaped or len(fields) != 5 or fields[:4] != [HOST, HOST_PORT, DATABASE, BACKUP_USER]
            or not fields[4]):
        raise BackupCredentialError()
    escape_field(fields[4])
    return fields[4]


def passfile_bytes(password):
    return (':'.join(escape_field(v) for v in (HOST, CONTAINER_PORT, DATABASE, BACKUP_USER, password))+'\n').encode()


def redact(raw, password):
    text = raw.decode('utf-8', errors='replace')
    for secret in sorted({password, escape_field(password)}, key=len, reverse=True):
        text = text.replace(secret, '[REDACTED]')
    text = re.sub(r'(?i)(password|token|secret|api[_-]?key)([=:]+)[^\s]+', r'\1\2[REDACTED]', text)
    return text[:8192]


CREATE_PASSFILE = r'''use strict; use warnings; use File::Temp qw(tempfile); use JSON::PP;
binmode(STDIN); my $raw=do {local $/; <STDIN>};
die "Invalid private handoff\n" unless defined($raw) && length($raw)>0 && length($raw)<=16384;
my ($file,$path);
eval {
  ($file,$path)=tempfile('digital-twin-m1-08-backup-XXXXXXXXXXXX',SUFFIX=>'.pgpass',DIR=>'/dev/shm',UNLINK=>0);
  chmod(0600,$path)==1 or die;
  binmode($file); print {$file} $raw or die; close($file) or die;
  my @s=lstat($path); die unless @s && -f _ && $s[4]==$> && ($s[2]&0777)==0600 && $s[3]==1;
  print JSON::PP->new->canonical->encode({path=>$path,mode=>'0600',owner_matches=>JSON::PP::true});
};
if ($@) {unlink($path) if defined($path); die "Private backup handoff failed\n";}
'''

CLEAN_PASSFILE = r'''use strict; use warnings;
my $path=$ARGV[0];
die "Invalid cleanup path\n" unless defined($path) && $path=~m{^/dev/shm/digital-twin-m1-08-backup-[A-Za-z0-9_]{12}\.pgpass$};
my @s=lstat($path);
die "Private backup cleanup refused\n" unless @s && -f _ && $s[4]==$> && ($s[2]&0777)==0600 && $s[3]==1;
unlink($path)==1 or die "Private backup cleanup failed\n";
die "Private backup file remains\n" if -e $path || -l $path;
print "removed\n";
'''


def prefix(container, *, interactive=False):
    if not re.fullmatch('[a-f0-9]{64}', container):
        raise BackupCredentialError()
    return ['exec', *(['--interactive'] if interactive else []), '--user', 'postgres', container,
            '/usr/bin/env', '-i', 'PATH=/usr/bin:/bin', 'LANG=C']


def dump_arguments(container, path):
    if not re.fullmatch(PATH_PATTERN, path):
        raise BackupCredentialError()
    return [*prefix(container), 'PGPASSFILE='+path, 'PGSSLMODE=disable',
            'PGGSSENCMODE=disable', 'PGCONNECT_TIMEOUT=3',
            '/usr/bin/pg_dump', '--no-password', '--format=custom', '--host='+HOST,
            '--port='+CONTAINER_PORT, '--username='+BACKUP_USER, '--dbname='+DATABASE]


@contextmanager
def temporary_passfile(process, container, raw_admin_entry, audit):
    password = decode_admin_password(raw_admin_entry)
    response = process.run([*prefix(container, interactive=True), '/usr/bin/perl', '-e', CREATE_PASSFILE],
                           passfile_bytes(password))
    audit(dict(operation='create-private-passfile', exit_status=response.returncode,
               stderr=redact(response.stderr, password)))
    if response.returncode:
        raise BackupCredentialError()
    try:
        metadata = json.loads(response.stdout)
    except (ValueError, UnicodeDecodeError):
        raise BackupCredentialError() from None
    path = metadata.get('path', '')
    if (not re.fullmatch(PATH_PATTERN, path) or metadata.get('mode') != '0600'
            or metadata.get('owner_matches') is not True):
        raise BackupCredentialError()
    audit(dict(operation='private-passfile-metadata', mode='0600', owner_matches=True))
    try:
        yield path, password
    finally:
        response = process.run([*prefix(container), '/usr/bin/perl', '-e', CLEAN_PASSFILE, path])
        removed = response.returncode == 0 and response.stdout.strip() == b'removed'
        audit(dict(operation='remove-private-passfile', exit_status=response.returncode,
                   removed=removed, stderr=redact(response.stderr, password)))
        if not removed:
            raise BackupCredentialError()


def dump_archive(process, container, raw_admin_entry, audit):
    """Return dump bytes only; cleanup is mandatory on success or dump failure."""
    with temporary_passfile(process, container, raw_admin_entry, audit) as (path, password):
        response = process.run(dump_arguments(container, path))
        audit(dict(operation='pg_dump', exit_status=response.returncode, bytes=len(response.stdout),
                   stderr=redact(response.stderr, password)))
        if response.returncode or not response.stdout.startswith(b'PGDMP'):
            raise BackupCredentialError()
        return response.stdout
