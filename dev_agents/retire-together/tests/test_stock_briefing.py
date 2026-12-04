import pytest
from fastapi import HTTPException
from backend import stock_briefing as b
from tools.report_ai import ReportAIError


def test_briefing_only_sends_public_identifiers(monkeypatch):
    def rows(**kwargs):
        assert kwargs == dict(owner='me', live=False, asset_class='stock', pocket='cash')
        return {'holdings': [{'ticker': 'AMZN', 'ticker_name': 'Amazon', 'qty': 999, 'value': 123456, 'account_id': 'private-account'}]}
    monkeypatch.setattr(b, 'holdings', rows)
    def research(query, **kwargs):
        assert 'Amazon' in query and 'AMZN' in query
        assert all(x not in query for x in ['999', '123456', 'private-account'])
        assert '유료 본문 접근' in kwargs['instructions']
        return {'text': '{"articles": []}', 'sources': []}
    monkeypatch.setattr(b, 'research', research)
    result = b.briefing('me')
    assert result['total_symbols'] == 1
    assert result['articles'] == []
    assert result['limit'] == 10


def test_no_holdings_does_not_call_ai(monkeypatch):
    monkeypatch.setattr(b, 'holdings', lambda **kw: {'holdings': []})
    monkeypatch.setattr(b, 'research', lambda *a, **kw: pytest.fail('No request expected'))
    with pytest.raises(HTTPException) as exc:
        b.briefing()
    assert exc.value.status_code == 422
    assert not b._lock.locked()


def test_provider_error_releases_lock(monkeypatch):
    monkeypatch.setattr(b, 'holdings', lambda **kw: {'holdings': [{'ticker': 'AMZN', 'ticker_name': 'Amazon'}]})
    def fail(*a, **kw):
        raise ReportAIError('검색 실패')
    monkeypatch.setattr(b, 'research', fail)
    with pytest.raises(HTTPException) as exc:
        b.briefing()
    assert exc.value.status_code == 503
    assert not b._lock.locked()


def test_current_sources_can_be_reselected_without_fetching_paid_content(monkeypatch):
    import datetime as dt
    import json
    from zoneinfo import ZoneInfo
    day = dt.datetime.now(ZoneInfo('Asia/Seoul')).date().isoformat()
    url = f'https://www.bloomberg.com/news/articles/{day}/test'
    monkeypatch.setattr(b, 'holdings', lambda **kw: {'holdings': [{'ticker': 'AMZN', 'ticker_name': 'Amazon'}]})
    monkeypatch.setattr(b, 'research', lambda *a, **kw: {'text': '{"articles": []}', 'sources': [{'url': url, 'title': 'Amazon report'}]})
    def refine(instructions, query):
        assert 'candidates' in query and 'Amazon report' in query
        return json.dumps({'articles': [{'title': '아마존 소식', 'url': url, 'published_at': None, 'category': '보유 종목', 'related_symbols': ['AMZN'], 'reason': '보유 기업 소식 확인', 'event_key': 'amazon'}]})
    monkeypatch.setattr(b, 'generate', refine)
    result = b.briefing('me')
    assert len(result['articles']) == 1
    assert result['articles'][0]['full_text_verified'] is False
