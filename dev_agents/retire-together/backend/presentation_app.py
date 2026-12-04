"""Separate, fail-closed presentation server. No production routers or scheduler.

Run only through scripts/presentation.py. Every financial path resolves to its
own temporary workspace. Unknown endpoints never fall through to the real app.
"""
import json
import os
from copy import deepcopy
from datetime import date
from pathlib import Path
from threading import RLock

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError
from starlette.concurrency import run_in_threadpool

from backend.presentation_data import SEED, SHEET_URL, candidate, ident, seed_ledger


def create_app(root: Path, seed=None, source='bundled'):
    # A dedicated process is required: do not attach this app to backend.main.
    if os.environ.get('RETIRE_PRESENTATION_ROOT') != str(root.resolve()) or os.environ.get('RETIRE_SHEETS') != 'off':
        raise RuntimeError('Use scripts/presentation.py to start an isolated presentation process')
    from tools.data_context import workspace
    from backend import storage, property as prop, property_move as move, retirement
    from tools.property_move import income_price_ratio, capital_shortfall
    from backend.strategies import load_strategy_display
    data=deepcopy(seed or SEED)
    lock=RLock()
    app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
    def scoped(fn):
        with lock:
            token=workspace.set(root)
            try: return fn()
            finally: workspace.reset(token)
    scoped(lambda: seed_ledger(data))
    def reset():
        # Only the dedicated workspace database is reset, never a configured path.
        (root/'financial.sqlite3').unlink(missing_ok=True)
        seed_ledger(data)
        return {'ok':True}
    def months(start=None,end=None):
        y,m=map(int,(end or date.today().strftime('%Y-%m')).split('-'))
        endn=y*12+m-1
        if start:
            y,m=map(int,start.split('-'));begin=y*12+m-1
        else: begin=endn-11
        return [f'{n//12:04d}-{n%12+1:02d}' for n in range(max(begin,endn-119),endn+1)]
    def series(price,start=None,end=None):
        return [{'month':m,'count':3+i%5,'median':round(price*(.9+.1*i/max(len(ms)-1,1))/1000000)*1000000} for ms in [months(start,end)] for i,m in enumerate(ms)]
    def watch(owner):
        plan=move.read_plan(owner);net=move._capital(owner)['net']
        items=[]
        for c in plan['candidates']:
            monthly=series(c['price'] or 1400000000)
            latest={'price':monthly[-1]['median'],'date':date.today().isoformat(),'floor':12,'area':c['area_m2']}
            area={'area':int(c['area_m2']),'count':sum(m['count'] for m in monthly),'median':latest['price'],'latest':latest,'monthly':monthly,'funding':capital_shortfall(latest['price'],net),'pir':income_price_ratio(latest['price'],**plan['pir'])}
            items.append({'id':c['id'],'name':c['name'],'summary':{'count':area['count'],'areas':[area]},'missing':None})
        return {'configured':True,'months':12,'watch':items}
    def discover(owner):
        plan=move.read_plan(owner);net=move._capital(owner)['net'];saved={c['id'] for c in plan['candidates']}
        items=[]
        for c in data['candidates']:
            if ident(c['name']) in saved: continue
            pir=income_price_ratio(c['price'],**plan['pir'])
            if pir.get('status')!='within': continue
            items.append({'id':ident(c['name']),'name':c['name'],'district':c['district'],'area':c['area'],'price':c['price'],'date':date.today().isoformat(),'count':12,'funding':capital_shortfall(c['price'],net),'pir':pir,'candidate':candidate(c),'point':{'lat':c['lat'],'lng':c['lng'],'approx':True},'age_years':10,'build_year':date.today().year-10,'reason':'기능 설명용으로 작성한 가상 후보입니다.','pros':[],'cons':[],'popularity':[]})
        return {'items':items,'cached_count':len(items),'available_capital':net,'total':len(items),'as_of':date.today().isoformat(),'months':12,'area_min':59,'area_max':84,'missing':[],'ai_status':'cached','ai_error':None,'source_url':SHEET_URL}
    def dispatch(path,method,q,body):
        owner=q.get('owner','together')
        if owner not in ('me','partner','together'):raise HTTPException(422,'소유자 범위를 확인해 주세요.')
        if path in ('auth/status','health'):return {'mode':'local','login_enabled':False,'presentation':True,'status':'ok'}
        if path=='presentation/status':return {'presentation':True,'source':source,'sheet_url':SHEET_URL}
        if path=='presentation/reset' and method=='POST':return reset()
        if path in ('google/status','google/shared/status'):return {'active':False,'health':'ok','data_started':False}
        if method=='GET':
            if path=='family':return storage.get_family()
            if path=='dashboard':return storage.dashboard(owner)
            if path=='assets':return storage.list_assets()
            if path=='strategies':return load_strategy_display()
            if path=='retirement':return retirement.current()
            if path=='property':return prop.list_homes(owner)
            if path=='property-move':return move.get_plan(owner,include_homes=True)
            if path=='property-move/watch':return watch(owner)
            if path=='property-move/places':return {'configured':True,'items':[{'id':ident(c['name']),'point':{'lat':c['lat'],'lng':c['lng'],'approx':True},'places':None} for c in data['candidates']]}
            if path=='property-move/history':
                w=watch(owner)
                return {'configured':True,'months':months(q.get('start'),q.get('end')),'series':[{'id':c['id'],'unavailable_months':[],'areas':[{'area':a['area'],'monthly':series(a['latest']['price'],q.get('start'),q.get('end'))} for a in c['summary']['areas']]} for c in w['watch']],'baseline':{'monthly':series(data['homes'][0]['value'],q.get('start'),q.get('end')),'unavailable_months':[]}}
            if path=='property/trades':
                h=next((h for h in data['homes'] if h['name']==q.get('name')),data['homes'][0]);return {'configured':True,'trades':[],'monthly':series(h['value'])}
            if path=='property/market/status':return {'configured':False}
            if path=='property/market/listings':return {'status':'unmatched','listings':[],'summary':None}
            if path=='holdings':return demo_holdings(storage.dashboard(owner))
        if method=='POST' and path=='property-move/discover':return discover(owner)
        if method=='PUT' and path=='property-move':return move.save_plan(move.MoveInput(**body),owner)
        if method=='PUT' and path=='family':return storage.save_family(storage.FamilyInput(**body))
        if method=='PUT' and path=='retirement/plan':return retirement.save_plan_api(retirement.PlanInput(**body))
        if method=='POST' and path=='retirement/preview':return retirement.preview_plan_api(retirement.PlanInput(**body))
        raise HTTPException(403,'시연 모드에서는 이 기능을 실행하지 않습니다. 실제 자료·외부 연결은 사용하지 않아요.')
    @app.api_route('/api/{path:path}',methods=['GET','POST','PUT','DELETE','PATCH','OPTIONS'])
    async def api(path:str,request:Request):
        # Prevent a different website from changing this local demo session.
        from urllib.parse import urlsplit
        if urlsplit(str(request.base_url)).hostname not in ('127.0.0.1','localhost','::1'):
            raise HTTPException(400,'Local presentation only')
        origin=request.headers.get('origin')
        if request.method not in ('GET','HEAD') and origin and origin!=str(request.base_url).rstrip('/'):
            raise HTTPException(403,'다른 사이트의 요청은 허용하지 않습니다.')
        try:
            body=await request.json() if request.method in ('POST','PUT','PATCH') and await request.body() else {}
            result=await run_in_threadpool(scoped,lambda:dispatch(path,request.method,request.query_params,body))
            from fastapi.encoders import jsonable_encoder
            return JSONResponse(jsonable_encoder(result),headers={'Cache-Control':'no-store','X-Retire-Presentation':'1'})
        except ValidationError:
            raise HTTPException(422,'시연 입력값을 확인해 주세요.') from None
    @app.get('/')
    def index(request:Request):
        if request.query_params.get('presentation')!='1':return RedirectResponse('/?presentation=1#property')
        from fastapi.responses import FileResponse
        return FileResponse(Path(__file__).resolve().parents[1]/'web/dist/index.html')
    # Serve only build assets, never public previews, uploads or source directories.
    dist=Path(__file__).resolve().parents[1]/'web/dist'
    for folder in ('assets','fonts'):
        if (dist/folder).exists():app.mount('/'+folder,StaticFiles(directory=dist/folder))
    return app


def demo_holdings(snapshot):
    assets=[a for a in snapshot['assets'] if a['pocket']=='cash' and a['assetClass']=='stock']
    value=sum(a['amount'] for a in assets)
    totals={'value':value,'buy_value':round(value/.96),'total_return':value-round(value/.96),'total_rate':-4 if value else None,'cost_known':len(assets),'count':len(assets),'today_return':0,'today_rate':0}
    rows=[{'account_id':a['id'],'ticker_name':'가상 글로벌 주식 ETF','ticker':None,'qty':100,'price':a['amount']//100,'live':False,'value':a['amount'],'buy_value':round(a['amount']/.96),'avg_cost':round(a['amount']/.96/100),'total_return':a['amount']-round(a['amount']/.96),'total_rate':-4,'today_return':0,'today_rate':0,'weight':100,'asset_class':'stock','stock_group':'us','buy_source':'시연 예시'} for a in assets]
    return {'accounts':[{**totals,'id':a['id'],'label':a['name'],'owner':a['owner'],'as_of':date.today().isoformat(),'age_days':0,'stale':False} for a in assets],'holdings':rows,'total':totals,'movers':{'drivers':rows,'top':rows},'live':False,'stale_days':7,'quote_failed':[],'missing_ticker':[]}
