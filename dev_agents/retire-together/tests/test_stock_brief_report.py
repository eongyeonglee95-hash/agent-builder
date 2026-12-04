import json
from types import SimpleNamespace
import pytest
from fastapi import HTTPException
from backend import stock_brief_report as api
from tools.report_ai import ReportAIError

@pytest.fixture
def setup(monkeypatch, tmp_path):
    monkeypatch.setattr(api.storage, 'DB_PATH', tmp_path / 'ledger.sqlite3')
    facts = {'positions': [{'name': 'Example', 'ticker': 'EX'}], 'evidence': {'basis': {'dates': ['2026-01-01']}, 'positions': [{'name': 'Example', 'weight': 100}]}}
    monkeypatch.setattr(api, 'snapshot', lambda *args: {'facts': facts})
    monkeypatch.setattr(api, 'research', lambda *args, **kwargs: {'text': 'Verified public filing', 'sources': [{'title': 'Filing', 'url': 'https://www.sec.gov/example'}]})
    payload = {'headline': '실적과 공시를 함께 확인하세요', 'summary': '확인된 공개 자료 기준입니다.', 'findings': [{'topic': topic, 'title': '실적 확인', 'explanation': '자료 기준 판단입니다.', 'counterpoint': '현재 매수를 뜻하지 않습니다.', 'status': '조건부 해석', 'source_ids': [0], 'as_of': '2026-01-01'} for topic in ['계좌 핵심', '가치 점검', '기관 수급']], 'next_checks': ['다음 실적 발표를 확인하세요.']}
    monkeypatch.setattr(api, 'generate', lambda *args, **kwargs: json.dumps(payload))
    return SimpleNamespace(state=SimpleNamespace()), facts, payload

def test_latest_is_persisted_and_owner_isolated(setup):
    request, facts, _ = setup
    assert api.latest(request, 'me')['report'] is None
    result = api.create(request, 'me')['report']
    assert api.latest(request, 'me')['report'] == result
    assert api.latest(request, 'partner')['report'] is None
    facts['changed'] = True
    assert api.latest(request, 'me')['report']['outdated']

def test_failure_preserves_last_success(setup, monkeypatch):
    request, _, _ = setup
    previous = api.create(request, 'me')['report']
    def fail(*args, **kwargs): raise ReportAIError('연결 실패')
    monkeypatch.setattr(api, 'research', fail)
    with pytest.raises(HTTPException): api.create(request, 'me')
    assert api.latest(request, 'me')['report'] == previous
    assert not api._lock.locked()

@pytest.mark.parametrize('invalid', ['source', 'date', 'missing', 'topics'])
def test_unverified_claims_never_saved(setup, invalid):
    request, _, payload = setup
    if invalid == 'source': payload['findings'][1]['source_ids'] = [99]
    if invalid == 'date': payload['findings'][1]['as_of'] = '2099-01-01'
    if invalid == 'missing': payload['findings'][1]['source_ids'] = []
    if invalid == 'topics': payload['findings'][1]['topic'] = '계좌 핵심'
    with pytest.raises(HTTPException): api.create(request, 'me')
    assert api.latest(request, 'me')['report'] is None

def test_web_scope_separates_households_and_sheet_bindings(setup, monkeypatch, tmp_path):
    from backend.shared_data_store import DataStore
    request, _, _ = setup
    request.state.auth_config = SimpleNamespace(db_path=tmp_path / 'auth.sqlite3')
    request.state.identity = {'household_id': 'family-a'}
    monkeypatch.setattr(DataStore, 'binding', lambda self, hid: {'spreadsheet_id': 'sheet-a'})
    api.create(request, 'me')
    request.state.identity = {'household_id': 'family-b'}
    assert api.latest(request, 'me')['report'] is None
    request.state.identity = {'household_id': 'family-a'}
    monkeypatch.setattr(DataStore, 'binding', lambda self, hid: {'spreadsheet_id': 'sheet-b'})
    assert api.latest(request, 'me')['report'] is None
