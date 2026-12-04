#!/usr/bin/env python3
"""Start the demo on its own origin; no production API or scheduler is imported."""
import argparse
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8811)
    args=parser.parse_args()
    source=ROOT/'data/fixtures/presentation/seed.json'
    synced=ROOT/'data/local/presentation/sheet-snapshot.json'
    data=json.loads((synced if synced.exists() else source).read_text())
    if data.get('schema')!='retire-presentation-v1':raise SystemExit('Invalid presentation snapshot')
    with TemporaryDirectory(prefix='retire-presentation-') as directory:
        root=Path(directory)
        os.environ['RETIRE_PRESENTATION_ROOT']=str(root.resolve())
        os.environ['RETIRE_SHEETS']='off'
        os.environ['RETIRE_AUTH_MODE']='local'
        for name,file in {'RETIRE_ACCOUNTS_PATH':'accounts.yaml','RETIRE_ASSET_MAP_PATH':'asset_map.yaml','RETIRE_UPLOAD_DIR':'uploads','RETIRE_SNAPSHOT_DIR':'snapshots','RETIRE_DECISIONS_PATH':'DECISIONS.md','RETIRE_AUTH_DB':'auth.sqlite3','RETIRE_GOOGLE_WEB_CLIENT':'client.json'}.items():os.environ[name]=str(root/file)
        (root/'accounts.yaml').write_text('accounts: []\npools: {}\n')
        (root/'asset_map.yaml').write_text('assets: {}\nclass_defaults: {}\n')
        from backend import storage
        storage.DB_PATH=root/'financial.sqlite3'
        from backend.presentation_app import create_app
        import uvicorn
        print(f'시연 전용: http://127.0.0.1:{args.port}/?presentation=1#property',flush=True)
        uvicorn.run(create_app(root,data,'sheet-snapshot' if synced.exists() else 'bundled'),host='127.0.0.1',port=args.port,log_level='warning')

if __name__=='__main__':main()
