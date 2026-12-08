"""Opt-in, process-bounded HTTPS transport. Imports/configuration never connect."""
import base64
import http.client
import json
import os
from pathlib import Path
import socket
import ssl
import subprocess
import sys
from dataclasses import dataclass
from typing import Protocol

HOST = 'api.voyageai.com'
ENDPOINT = '/v1/contextualizedembeddings'


@dataclass(frozen=True)
class HttpResponse:
    status: int
    body: bytes
    retry_after_seconds: int | None = None


class HttpTransport(Protocol):
    def post(self, body: bytes, *, timeout: int, max_bytes: int) -> HttpResponse: ...


def _exchange(request):
    """Child-only network operation; direct HTTPS intentionally ignores all proxies."""
    connection = None
    try:
        connection = http.client.HTTPSConnection(
            HOST, timeout=request['timeout'], context=ssl.create_default_context())
        connection.request('POST', ENDPOINT, body=base64.b64decode(request['body']),
                           headers={'Authorization': 'Bearer ' + request['key'],
                                    'Content-Type': 'application/json', 'Accept': 'application/json'})
        response = connection.getresponse()
        # HTTPSConnection never follows redirects or consults proxy environment settings.
        body = response.read(request['max_bytes'] + 1)
        if len(body) > request['max_bytes']:
            return {'error': 'response_too_large'}
        retry_after = response.getheader('Retry-After') if response.status == 429 else None
        delay = None if retry_after is None else (
            int(retry_after) if retry_after.isascii() and retry_after.isdecimal()
            and len(retry_after) <= 3 else -1)
        return {'status': response.status, 'body': base64.b64encode(body).decode('ascii'),
                'retry_after_seconds': delay}
    except (TimeoutError, socket.timeout):
        return {'error': 'timeout'}
    except Exception:
        return {'error': 'transport'}
    finally:
        if connection is not None:
            connection.close()


class StandardHttpsTransport:
    """Requires explicit live opt-in AND a key. No retries, redirects or proxies."""
    def __init__(self, *, api_key=None, allow_live=False):
        self._key = api_key
        self._allow_live = allow_live

    def __repr__(self):
        return 'StandardHttpsTransport(credentials=redacted)'

    def post(self, body, *, timeout, max_bytes):
        from .embedding_models import EmbeddingError
        if (type(body) is not bytes or len(body) > 524288
                or type(timeout) is not int or not 1 <= timeout <= 30
                or type(max_bytes) is not int or not 1024 <= max_bytes <= 8388608
                or self._allow_live is not True or type(self._key) is not str
                or not self._key or len(self._key) > 4096
                or any(ord(c) < 33 or ord(c) > 126 for c in self._key)):
            raise EmbeddingError('invalid_configuration')
        request = json.dumps({'key': self._key, 'body': base64.b64encode(body).decode('ascii'),
                              'timeout': timeout, 'max_bytes': max_bytes}).encode()
        # Key goes through stdin, never command arguments or inherited environment.
        environment = {key: value for key, value in os.environ.items()
                       if key in {'PATH', 'SYSTEMROOT'}}
        process = None
        try:
            process = subprocess.Popen([sys.executable, '-I', '-B', str(Path(__file__).resolve())],
                                       stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                       stderr=subprocess.DEVNULL, env=environment)
            output, _ = process.communicate(request, timeout=timeout)
            if process.returncode != 0 or len(output) > max_bytes * 2 + 1024:
                raise EmbeddingError('transport')
            result = json.loads(output)
            if 'error' in result:
                category = result['error']
                raise EmbeddingError(category if category in {'timeout', 'transport', 'response_too_large'} else 'transport')
            return HttpResponse(result['status'], base64.b64decode(result['body'], validate=True),
                                result.get('retry_after_seconds'))
        except subprocess.TimeoutExpired:
            process.kill()
            process.communicate()
            raise EmbeddingError('timeout') from None
        except EmbeddingError:
            raise
        except Exception:
            raise EmbeddingError('transport') from None
        finally:
            if process is not None and process.poll() is None:
                process.kill()
                process.communicate()


if __name__ == '__main__':
    # This private worker is never called by imports, tests or offline configuration.
    try:
        value = _exchange(json.loads(sys.stdin.buffer.read(1048577)))
    except Exception:
        value = {'error': 'transport'}
    sys.stdout.write(json.dumps(value))
