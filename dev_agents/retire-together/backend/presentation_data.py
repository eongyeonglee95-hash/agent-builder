"""Synthetic presentation seed only. Never import household data into this module."""
from copy import deepcopy
from uuid import UUID, uuid5

SHEET_ID = '1U-BUfiXHKzTTnMGJsXaFUBtnz_G2mQFKtYvUhDN-Kw8'
SHEET_URL = f'https://docs.google.com/spreadsheets/d/{SHEET_ID}/edit'
NAMESPACE = UUID('9819ee84-7431-4ffd-ae55-a034969791aa')
def ident(name):
    return str(uuid5(NAMESPACE, name))

SEED = {
 'schema': 'retire-presentation-v1',
 'family': {'me': {'name':'김시연','age':39,'gender':'male','role':'husband'}, 'partner':{'name':'이체험','age':37,'gender':'female','role':'wife'}, 'retirement_age':60,'target_amount':2000000000},
 'homes': [
  {'name':'가상 한빛아파트','owner':'me','value':950000000,'area_m2':84,'purchase_price':650000000,'purchase_month':'2020-04','tenure':'live','loan':200000000,'deposit':0},
  {'name':'가상 푸른마을','owner':'partner','value':450000000,'area_m2':59,'purchase_price':300000000,'purchase_month':'2019-09','tenure':'jeonse','loan':50000000,'deposit':180000000}],
 'assets': [
  {'name':'시연 생활비 통장','account':'가상은행','owner':'me','pocket':'cash','assetClass':'cash','amount':60000000},
  {'name':'시연 예비자금','account':'가상은행','owner':'partner','pocket':'cash','assetClass':'cash','amount':40000000},
  {'name':'시연 주식 계좌','account':'가상증권','owner':'me','pocket':'cash','assetClass':'stock','amount':80000000},
  {'name':'시연 퇴직연금 DC','account':'가상증권','owner':'me','pocket':'retirement','assetClass':'stock','amount':150000000,'pension_layer':2},
  {'name':'시연 연금저축','account':'가상증권','owner':'partner','pocket':'retirement','assetClass':'mixed','amount':70000000,'pension_layer':3}],
 'pir': {'annual_me':70000000,'annual_partner':60000000,'lower':10,'upper':15},
 'candidates': [
  {'name':'가상 강남센트럴','district':'강남구','area':84,'price':1500000000,'lat':37.502,'lng':127.055},
  {'name':'가상 서초리버뷰','district':'서초구','area':84,'price':1650000000,'lat':37.498,'lng':127.005},
  {'name':'가상 송파파크','district':'송파구','area':84,'price':1400000000,'lat':37.51,'lng':127.10},
  {'name':'가상 강남포레','district':'강남구','area':59,'price':1550000000,'lat':37.496,'lng':127.06},
  {'name':'가상 서초가든','district':'서초구','area':59,'price':1600000000,'lat':37.492,'lng':127.015},
  {'name':'가상 송파레이크','district':'송파구','area':59,'price':1450000000,'lat':37.505,'lng':127.105}],
}

# Small, editable tables; no real ledger IDs, addresses, accounts or cache exports.
def sheet_tables(data=None):
    d = data or SEED
    return {
      '시연안내': [['항목','값'],['schema', d['schema']],['데이터 구분','모든 인물·자산·단지·가격은 가상 예시'],['시트 역할','시연 전용 원본 · 실제 자산 시트와 분리'],['저장','화면 체험은 임시 저장 · 서버 재시작 시 원복'],['AI','미리 만든 예시 결과 · 유료 API 호출 없음'],['주의','시연용 시트에 실제 개인정보를 입력하지 마세요']],
      '가족': [['구분','이름','나이','성별','역할']]+[[k,p['name'],p['age'],p['gender'],p['role']] for k,p in d['family'].items() if k in ('me','partner')],
      '자산': [['name','account','owner','pocket','assetClass','amount','pension_layer']]+[[a.get(k,'') for k in ('name','account','owner','pocket','assetClass','amount','pension_layer')] for a in d['assets']],
      '우리집': [['name','owner','value','area_m2','purchase_price','purchase_month','tenure','loan','deposit']]+[[h[k] for k in ('name','owner','value','area_m2','purchase_price','purchase_month','tenure','loan','deposit')] for h in d['homes']],
      '후보단지': [['name','district','area','price','lat','lng']]+[[c[k] for k in ('name','district','area','price','lat','lng')] for c in d['candidates']],
      '설정': [['항목','값'],*[[k,v] for k,v in d['pir'].items()],['retirement_age',d['family']['retirement_age']],['target_amount',d['family']['target_amount']]],
    }


def candidate(c):
    return {'id':ident(c['name']), 'name':c['name'], 'address':{'building':c['name'],'jibun':f"서울특별시 {c['district']} 가상동 1",'sigungu_code':{'강남구':'11680','서초구':'11650','송파구':'11710'}[c['district']]},'area_m2':c['area'],'price':c['price'],'price_basis':'manual','price_date':None,'asking_low':None,'asking_high':None,'asking_date':None,'purchase_costs':None,'memo':'시연용 가상 단지','living':{}}


def seed_ledger(data):
    from datetime import date
    from backend import storage, property as prop, property_move, retirement
    today=date.today().isoformat()
    storage.save_family(storage.FamilyInput(**data['family'],version=0))
    for a in data['assets']:
        storage.create_asset(storage.AssetCreate(**a, as_of=today,request_id=ident(a['name'])))
    for h in data['homes']:
        fields={k:v for k,v in h.items() if k!='loan'}
        prop.create_home(prop.HomeCreate(**fields,as_of=today,new_loans=[{'name':'시연 주담대','amount':h['loan']}],request_id=ident(h['name'])))
    for owner in ('together','me','partner'):
        property_move.save_plan(property_move.MoveInput(pir=data['pir'],candidates=[candidate(c) for c in data['candidates'][:3]]),owner)
    retirement.save_plan(retirement.PlanInput(version=0,monthly_need=3500000))
