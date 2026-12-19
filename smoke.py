"""Tests de bout en bout. Lancer depuis la racine après compilation avec Python, requests et Playwright."""
from pathlib import Path
import os,tempfile,subprocess,time,shutil,requests,concurrent.futures
from playwright.sync_api import sync_playwright
jar=Path("target/SmartParking.jar").resolve()
url="http://127.0.0.1:8080"
os.environ["NO_PROXY"]="127.0.0.1,localhost"
os.environ["no_proxy"]=os.environ["NO_PROXY"]
with tempfile.TemporaryDirectory() as folder:
 def run(*args):
  return subprocess.Popen(["java","-jar",str(jar),*args],cwd=folder,stdout=log,stderr=log)
 def stop(p):
  if p.poll() is None:p.terminate()
  p.wait(timeout=15)
 def session(user):
  s=requests.Session()
  assert s.post(url+"/api/login",json=dict(user=user,password=user+"2026")).ok
  return s
 def state():
  return admin.get(url+"/api/state").json()
 log=open("smoke.log","w")
 server=run("demo")
 extra=None
 try:
  for i in range(80):
   try:
    if requests.get(url+"/api/state").status_code==401:break
   except requests.ConnectionError:pass
   time.sleep(.4)
  assert server.poll() is None
  admin=session("admin")
  time.sleep(1.8)
  assert len(state()["sites"])==3 and all(s["udp"] for s in state()["sites"])
  print(subprocess.check_output(["java","-jar",str(jar),"rmi"],cwd=folder,text=True))
  users=[session(name) for name in ("hassan","sara")]
  assert users[0].post(url+"/api/threshold",json=50).status_code==403
  assert users[1].get(url+"/api/history.csv").status_code==403
  spot=state()["sites"][0]["spots"].index("free")
  def book(s,op="reserve"):
   return s.post(url+"/api/booking",json=dict(site="P01",spot=spot,op=op)).status_code
  with concurrent.futures.ThreadPoolExecutor(2) as pool:
   statuses=list(pool.map(book,users))
  print("Réservations HTTP",statuses)
  assert sorted(statuses)==[200,409]
  assert book(users[statuses.index(409)],"cancel")==403
  assert book(admin,"cancel")==200
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=[])
   page=browser.new_page(viewport={"width":1330,"height":830})
   page.set_default_timeout(6000)
   page.goto(url)
   page.fill('[name=user]','admin')
   page.fill('[name=password]','admin2026')
   page.click('button.primary')
   page.wait_for_selector('.free')
   page.locator('.free').first.click()
   page.click('.modal .primary')
   page.wait_for_selector('.reserved')
   page.mouse.move(0,0)
   page.wait_for_timeout(700)
   page.screenshot(path="dashboard.png",full_page=True)
   page.get_by_text("Réservations",exact=True).click()
   page.wait_for_selector('.row')
   page.screenshot(path="bookings.png")
   page.click('.row .primary')
   page.get_by_text('Libérer',exact=True).click()
   page.wait_for_selector('.row',state="hidden")
   page.get_by_text('Journal',exact=True).click()
   page.fill('[name=value]','15')
   page.click('button.primary')
   page.wait_for_selector('.warning')
   page.wait_for_timeout(500)
   page.screenshot(path="journal.png")
   assert "Réservation" in admin.get(url+"/api/history.csv").content.decode()
   page.set_viewport_size({"width":390,"height":844})
   page.locator('aside button').first.click()
   assert page.evaluate("document.documentElement.scrollWidth<=390")
   browser.close()
  print("Interface, droits, alerte et export OK")
  extra=run("agent","P04","Fes","12")
  time.sleep(2)
  assert len(state()["sites"])==4
  stop(extra)
  time.sleep(8)
  assert not state()["sites"][-1]["online"]
  extra=run("agent","P04","Fes","12")
  time.sleep(2)
  assert state()["sites"][-1]["online"]
  print("P04 : perte et reprise OK")
 finally:
  if extra: stop(extra)
  stop(server)
  log.close()
