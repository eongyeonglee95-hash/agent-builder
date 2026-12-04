import datetime as dt
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from backend.main import app
from backend import property_history as history, property_move, property as prop


def test_window_bounds():
    assert history.month_window('2016-12', '2017-02') == ['2016-12', '2017-01', '2017-02']
    for start, end in [('2020-00', '2020-01'), ('2020-02', '2020-01'), ('2020-01', '2021-01'), ('2020-01', '2099-01')]:
        with pytest.raises(HTTPException):
            history.month_window(start, end)


def test_history_reuses_district_batches_and_preserves_missing(monkeypatch):
    address = {'sigungu_code': '11680', 'jibun': '서울 강남구 테스트동 1', 'building': '검증단지'}
    monkeypatch.setattr(prop, 'market_key', lambda: 'test-only')
    monkeypatch.setattr(property_move, 'read_plan', lambda owner: {'candidates': [{'id': 'a', 'address': address}, {'id': 'b', 'address': address}]})
    monkeypatch.setattr(prop, 'list_homes', lambda owner: {'homes': [{'asset': {'id': 'h', 'name': '검증단지'}, 'detail': {'address': address, 'area_m2': 84}}]})
    calls = []
    def fetch(code, month, key):
        calls.append((code, month))
        if month == '202002':
            raise HTTPException(502, 'test failure')
        if month == '202003':
            return []
        return [{'name': '검증단지', 'dong': '테스트동', 'jibun': '1', 'price': 1000000000, 'area': 84, 'date': '2020-01-15', 'floor': 3}]
    monkeypatch.setattr(prop, '_month_trades', fetch)
    result = history.history('2020-01', '2020-03', 'together', 'h')
    assert len(calls) == 3  # Both candidates and the home share the district download.
    assert result['series'][0]['unavailable_months'] == ['2020-02']
    assert result['series'][0]['areas'][0]['monthly'] == [{'month': '2020-01', 'count': 1, 'median': 1000000000}]
    assert result['baseline']['monthly'][0]['median'] == 1000000000
    assert result['baseline']['unavailable_months'] == ['2020-02']


def test_history_endpoint_validates_and_handles_missing_key(monkeypatch):
    monkeypatch.setattr(prop, 'market_key', lambda: None)
    with TestClient(app, base_url='http://127.0.0.1', headers={'Origin': 'http://127.0.0.1', 'X-Retire-Local': '1'}) as client:
        result = client.get('/api/property-move/history?start=2020-01&end=2020-12')
        assert result.status_code == 200
        assert result.json()['configured'] is False
        assert len(result.json()['months']) == 12
        assert client.get('/api/property-move/history?start=2020-01&end=2021-12').status_code == 422
