"""Full landing entry point and per-image consent. No external traffic or paid API."""
from pathlib import Path
import os, socket, subprocess, time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1",0)); port=sock.getsockname()[1]
base=f"http://127.0.0.1:{port}"
env={k:v for k,v in os.environ.items() if not (k.startswith("SUPABASE_") or "WINSTON" in k)}
env.update(PORT=str(port),TRACE_ACCOUNT_DELETION_ENABLED="false")
server=subprocess.Popen(["node","server.js"],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
    with sync_playwright() as p:
        installed=Path("/usr/lib/chromium/chromium").is_file()
        browser=p.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM_BIN") or ("/usr/bin/chromium" if installed else None),args=["--no-sandbox"])
        try:
            page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
            errors=[];uploads=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            def route(r):
                if r.request.url.startswith(base+"/api/origin/analyze"):
                    uploads.append(r.request)
                    r.fulfill(status=503,content_type="application/json",body='{"ok":false,"error_code":"fixture","error":"Offline mock"}')
                elif r.request.url.startswith(base+"/"): r.continue_()
                else: r.abort()
            page.route("**/*",route)
            for _ in range(50):
                try:
                    page.goto(base,wait_until="domcontentloaded",timeout=3000);break
                except Exception:time.sleep(.15)
            page.wait_for_function("typeof attemptWinstonAI==='function'")
            assert page.title()
            assert page.locator('#app_file_img').get_attribute('accept').startswith("image/jpeg,image/png")
            assert "Winston AI" in page.locator('#app_step_upload').inner_text()
            def invoke(mime):
                return page.evaluate("""async mime=>{const f=new File([new Uint8Array([1,2,3])],'test.'+(mime==='image/heic'?'heic':'png'),{type:mime});return attemptWinstonAI(f)}""",mime)
            heic=invoke("image/heic")
            assert heic["reason"]=="unsupported_image_type" and len(uploads)==0
            seen=[]
            def reject(dialog):seen.append(dialog.message);dialog.dismiss()
            page.once("dialog",reject)
            denied=invoke("image/png")
            assert denied["reason"]=="origin_consent_declined" and len(uploads)==0
            assert "Winston AI" in seen[0] and "metadata" in seen[0] and "not proof" in seen[0]
            page.once("dialog",lambda dialog:dialog.accept())
            result=invoke("image/png")
            assert result["reason"]=="fixture" and len(uploads)==1
            page.once("dialog",lambda dialog:dialog.dismiss())
            assert invoke("image/png")["reason"]=="origin_consent_declined" and len(uploads)==1
            match=page.evaluate("""async()=>{const f=new File([new Uint8Array([1,2,3])],'one.png',{type:'image/png'}),wrong=new File([new Uint8Array([4,5,6])],'two.png',{type:'image/png'});const hash=traceRawSha256Hex(await sha256Hex(new Uint8Array(await f.arrayBuffer())));return [await traceFileMatchesProof(f,{img_hash:hash}),await traceFileMatchesProof(wrong,{img_hash:hash}),await traceFileMatchesProof(null,{img_hash:hash})]}""")
            assert match==[True,False,False]
            response=page.goto(base+"/privacy")
            assert response.status==200 and "Winston AI" in page.locator("main").inner_text() and "Supabase" in page.locator("main").inner_text()
            assert not errors, errors[:10]
            print("TRACE mobile Chromium: full app loads, HEIC rejected before upload, explicit denied/accepted/denied consent, exact file-proof matching, privacy route and no page exceptions passed.")
        finally:browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
