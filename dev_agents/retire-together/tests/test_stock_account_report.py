import json
import pytest
from fastapi import HTTPException
from backend import stock_account_report as api
from tools.stock_account_report import account_facts
from tools.report_ai import ReportAIError


def data():
    return {'accounts': [{'as_of': '2026-11-20', 'stale': False, 'id': 'private-account'}], 'holdings': [
        {'ticker': 'AMZN', 'ticker_name': 'Amazon', 'value': 600, 'buy_value': 800, 'stock_group': 'us'},
        {'ticker': 'AMZN', 'ticker_name': 'Amazon', 'value': 200, 'buy_value': 100, 'stock_group': 'us'},
        {'ticker': 'KO', 'ticker_name': 'Coca Cola', 'value': 200, 'buy_value': None, 'stock_group': 'us'},
    ]}


def test_merges_accounts_and_keeps_partial_cost_coverage_explicit():
    facts = account_facts(data(), 10)
    assert facts['total_value'] == 1000
    assert len(facts['positions']) == 2
    assert facts['positions'][0]['pnl'] == -100
    assert facts['positions'][1]['pnl'] is None
    assert facts['known_pnl'] == -100
    assert facts['evidence']['coverage']['cost_coverage_pct'] == 80
    assert facts['evidence']['performance']['complete'] is False
    assert facts['evidence']['performance']['known_cost_return_rate'] == -11.11
    assert facts['scenario_amount'] == -80
    assert facts['evidence']['scenario']['portfolio_change_pct'] == -8


def test_partial_security_never_gets_invented_profit_or_loss_rank():
    d = data(); d['holdings'][1]['buy_value'] = None
    facts = account_facts(d, 100)
    assert facts['positions'][0]['pnl'] is None
    assert facts['loss_drivers'] == []
    assert facts['scenario_amount'] == -800
    assert facts['known_pnl'] == -200
    assert account_facts(d, 0)['scenario_amount'] == 0


def ai_response():
    return {'headline': '큰 보유 종목의 영향을 먼저 확인하세요', 'summary': '매입 정보가 일부 빠져 있어 전체 손익 판단에는 보완이 필요해요.',
            'findings': [{'title': '매입 정보 확인', 'kind': 'missing', 'explanation': '일부 매입금액이 비어 있어요.', 'evidence_ids': ['coverage'], 'next_step': '증권사 매입 내역을 확인하세요.'}], 'questions': ['투자 기간은 어느 정도인가요?']}


def test_ai_gets_ratios_not_money_or_account_identifiers(monkeypatch):
    monkeypatch.setattr(api, 'holdings', lambda **kwargs: data())
    def generate(instructions, source, schema):
        parsed = json.loads(source)
        assert 'private-account' not in source
        assert 'total_value' not in source and 'known_pnl' not in source and 'scenario_amount' not in source
        assert 'value' not in parsed['positions'][0]
        assert parsed['positions'][0]['weight'] == 80
        assert schema['additionalProperties'] is False
        return json.dumps(ai_response())
    monkeypatch.setattr(api, 'generate', generate)
    assert api.analyze('me', 10)['analysis']['findings'][0]['evidence_ids'] == ['coverage']


def test_ai_failure_still_returns_calculated_report(monkeypatch):
    monkeypatch.setattr(api, 'holdings', lambda **kwargs: data())
    def fail(*args, **kwargs):
        raise ReportAIError('연결 실패')
    monkeypatch.setattr(api, 'generate', fail)
    result = api.analyze('me', 10)
    assert result['facts']['total_value'] == 1000
    assert result['analysis'] is None and result['ai_error'] == '연결 실패'
    assert not api._lock.locked()


def test_unverified_evidence_is_rejected(monkeypatch):
    monkeypatch.setattr(api, 'holdings', lambda **kwargs: data())
    result = ai_response(); result['findings'][0]['evidence_ids'] = ['invented_news']
    monkeypatch.setattr(api, 'generate', lambda *args, **kwargs: json.dumps(result))
    assert api.analyze('me', 10)['analysis'] is None


def test_empty_holdings_does_not_call_ai(monkeypatch):
    monkeypatch.setattr(api, 'holdings', lambda **kwargs: {'holdings': []})
    monkeypatch.setattr(api, 'generate', lambda *args, **kwargs: pytest.fail('No AI call'))
    with pytest.raises(HTTPException) as error:
        api.analyze('me', 10)
    assert error.value.status_code == 422
    assert not api._lock.locked()


def test_specific_evidence_paths_are_validated_and_normalized(monkeypatch):
    monkeypatch.setattr(api, 'holdings', lambda **kwargs: data())
    result = ai_response(); result['findings'][0]['evidence_ids'] = ['coverage.cost_known']
    monkeypatch.setattr(api, 'generate', lambda *args, **kwargs: json.dumps(result))
    assert api.analyze('me', 10)['analysis']['findings'][0]['evidence_ids'] == ['coverage']
    result['findings'][0]['evidence_ids'] = ['coverage.invented']
    assert api.analyze('me', 10)['analysis'] is None


def test_generated_scores_and_targetless_judgments_are_not_shown(monkeypatch):
    monkeypatch.setattr(api, 'holdings', lambda **kwargs: data())
    result = ai_response()
    monkeypatch.setattr(api, 'generate', lambda *args, **kwargs: json.dumps(result))
    for headline in ['위험 점수 90점', '한 종목 비중이 너무 큽니다']:
        result['headline'] = headline
        assert api.analyze('me', 10)['analysis'] is None
