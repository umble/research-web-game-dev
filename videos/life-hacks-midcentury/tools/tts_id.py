"""Run the library's core/tts/tts_zh.py (edge-tts) through an HTTPS proxy: edge-tts uses aiohttp, which ignores
HTTPS_PROXY and uses certifi's CA list. This sets both from the environment, then runs tts_zh.py unchanged.
  $LIB/.venv/bin/python tools/tts_id.py lines_id.json voices_id"""
import os, sys, runpy
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
ca = os.environ.get('SSL_CERT_FILE')
import certifi, edge_tts
if ca: certifi.where = lambda: ca
if proxy:
    _init = edge_tts.Communicate.__init__
    def init(self, *a, **k): k.setdefault('proxy', proxy); _init(self, *a, **k)
    edge_tts.Communicate.__init__ = init
sys.argv = [os.path.join(LIB, 'core/tts/tts_zh.py')] + sys.argv[1:]
sys.path.insert(0, LIB)
runpy.run_path(sys.argv[0], run_name='__main__')
