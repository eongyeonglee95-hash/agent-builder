#!/usr/bin/env python3
"""Read the one allowlisted demo Sheet into a local snapshot. No Sheets writes."""
import json
from copy import deepcopy
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from backend.presentation_data import SEED,SHEET_ID


def decode(tables):
    data=deepcopy(SEED)
    if dict(tables['시연안내'][1:]).get('schema')!='retire-presentation-v1':
        raise ValueError('시연용 표식이 없는 시트는 불러올 수 없습니다.')
    def records(tab):
        rows=tables[tab];return [dict(zip(rows[0],row)) for row in rows[1:] if row]
    family=records('가족')
    for row in family:
        if row['구분'] not in ('me','partner'):raise ValueError('가족 구분 오류')
        data['family'][row['구분']]={'name':row['이름'],'age':int(row['나이']),'gender':row['성별'],'role':row['역할']}
    data['assets']=records('자산')
    for a in data['assets']:
        a['amount']=int(a['amount'])
        if a.get('pension_layer'):a['pension_layer']=int(a['pension_layer'])
        else:a.pop('pension_layer',None)
    data['homes']=records('우리집')
    for h in data['homes']:
        for key in ('value','area_m2','purchase_price','loan','deposit'):h[key]=int(h[key])
    data['candidates']=records('후보단지')
    for c in data['candidates']:
        c['price']=int(c['price']);c['area']=float(c['area']);c['lat']=float(c['lat']);c['lng']=float(c['lng'])
        if c['district'] not in ('강남구','서초구','송파구') or not 33<c['lat']<39 or not 124<c['lng']<132:raise ValueError('후보 위치 확인 필요')
    settings=dict(tables['설정'][1:])
    for key in data['pir']:data['pir'][key]=int(settings[key])
    for key in ('retirement_age','target_amount'):data['family'][key]=int(settings[key])
    from backend import storage,property as prop,property_move as move
    storage.FamilyInput(**data['family'],version=0)
    move.PirSettings(**data['pir'])
    from datetime import date
    for a in data['assets']:storage.AssetInput(**a,as_of=date.today())
    for h in data['homes']:prop.HomeInput(**{k:v for k,v in h.items() if k!='loan'})
    if not data['homes'] or len(data['homes'])>10 or len(data['candidates'])>50:raise ValueError('시연 데이터 개수를 확인해 주세요.')
    return data


def main():
    from tools.sheets import GoogleSheets,_session,API
    client=GoogleSheets(_session(),SHEET_ID)
    # Never open_sheets()/use_spreadsheet(): those select or change the real connection.
    tabs=['시연안내','가족','자산','우리집','후보단지','설정']
    response=client._call('GET',f'{API}/{SHEET_ID}/values:batchGet',params=[('ranges',f"'{tab}'!A1:J100") for tab in tabs]+[('valueRenderOption','UNFORMATTED_VALUE')])
    data=decode({tab:r.get('values',[]) for tab,r in zip(tabs,response['valueRanges'])})
    target=ROOT/'data/local/presentation/sheet-snapshot.json';target.parent.mkdir(parents=True,exist_ok=True)
    temp=target.with_suffix('.tmp');temp.write_text(json.dumps(data,ensure_ascii=False,indent=2));temp.replace(target)
    print('시연용 시트 6개 탭 읽기 완료. 실제 시트 연결·자료는 변경하지 않았습니다.')

if __name__=='__main__':
    try:main()
    except Exception as e:
        print(f'시연용 시트를 읽지 못했습니다 ({type(e).__name__}). 앱 Google 연결 계정의 시트 접근 권한을 확인해 주세요.',file=sys.stderr)
        raise SystemExit(1)
