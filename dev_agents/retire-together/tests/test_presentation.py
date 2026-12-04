import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from backend.presentation_data import SEED, sheet_tables

@pytest.fixture
def demo(tmp_path,monkeypatch):
    root=tmp_path/'demo';root.mkdir()
    monkeypatch.setenv('RETIRE_PRESENTATION_ROOT',str(root.resolve()))
    monkeypatch.setenv('RETIRE_SHEETS','off')
    from backend import storage
    private=tmp_path/'private.sqlite3';private.write_bytes(b'PRIVATE SENTINEL')
    monkeypatch.setattr(storage,'DB_PATH',private)
    # Any accidental external lookup is a failure, even if a key exists locally.
    import requests
    monkeypatch.setattr(requests.sessions.Session,'request',lambda *a,**k:pytest.fail('external request in demo'))
    from backend.presentation_app import create_app
    client=TestClient(create_app(root),base_url='http://127.0.0.1:8811')
    yield client
    assert private.read_bytes()==b'PRIVATE SENTINEL'


def test_isolated_read_and_mutation(demo):
    d=demo.get('/api/dashboard').json()
    assert d['property']==1400000000
    family=demo.get('/api/family').json()
    assert family['me']['name']=='김시연'
    p=demo.get('/api/property-move').json()
    assert p['capital']['net']==1150000000
    p['plan']['pir']['upper']=16
    assert demo.put('/api/property-move',json=p['plan']).status_code==200
    assert demo.get('/api/property-move').json()['pir']['upper']==16
    assert demo.post('/api/presentation/reset').status_code==200
    assert demo.get('/api/property-move').json()['pir']['upper']==15


def test_no_fallthrough_and_no_external_actions(demo):
    for path,method in [('/api/google/connect','post'),('/api/shared-data','get'),('/api/property/market/key','put'),('/api/register/kiwoom','post'),('/api/stock-briefing','post'),('/api/unknown','get')]:
        assert getattr(demo,method)(path).status_code==403
    assert demo.get('/previews/next-home/index.html').status_code==404
    assert demo.post('/api/presentation/reset',headers={'Origin':'https://elsewhere.example'}).status_code==403
    assert demo.get('/api/family',headers={'Host':'elsewhere.example'}).status_code==400


def test_candidates_history_and_saved_selection(demo):
    result=demo.post('/api/property-move/discover').json()
    assert result['ai_status']=='cached' and len(result['items'])==3
    plan=demo.get('/api/property-move').json()['plan']
    plan['candidates'].append(result['items'][0]['candidate'])
    assert demo.put('/api/property-move',json=plan).status_code==200
    assert len(demo.post('/api/property-move/discover').json()['items'])==2
    assert len(demo.get('/api/property-move/history?start=2026-01&end=2026-12').json()['series'])==4


def test_sheet_mapping_and_marker():
    from scripts.sync_presentation_sheet import decode
    assert decode(sheet_tables())==SEED
    tables=sheet_tables();tables['시연안내'][1][1]='real-sheet'
    with pytest.raises(ValueError):decode(tables)
