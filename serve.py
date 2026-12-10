import http.server, socketserver, sys
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.mjs':'text/javascript'}
    def log_message(self,*a): pass
port=int(sys.argv[1]) if len(sys.argv)>1 else 8765
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'site'))
socketserver.TCPServer.allow_reuse_address=True
socketserver.TCPServer(('',port),H).serve_forever()
