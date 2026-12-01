const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
class Fixture {
 static pokemon(id,name,sprite=null) {return {id,name,sprites:{front_default:sprite},types:[],abilities:[],stats:[{stat:{name:'hp'},base_stat:0}],species:{url:`https://pokeapi.co/api/v2/pokemon-species/${id}/`}};}
}
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL});
 try {
  const page=await browser.newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  // Test the requested classes in isolation from the explicitly excluded pulled theme bug.
  const html=readFileSync('public/index.html','utf8').replace(/<script type="module" src="\.\.\/app\.js"><\/script>/,'');
  await page.route('**/public/index.html',route=>route.fulfill({contentType:'text/html',body:html}));
  await page.route(/fonts\.(googleapis|gstatic)\.com/,route=>route.abort());
  let releaseEmpty, emptyStarted;
  const emptyGate=new Promise(resolve=>{releaseEmpty=resolve;});
  const emptyReady=new Promise(resolve=>{emptyStarted=resolve;});
  let releaseOld;
  const oldGate=new Promise(resolve=>{releaseOld=resolve;});
  let oldStarted;
  const oldReady=new Promise(resolve=>{oldStarted=resolve;});
  const requests=[];
  await page.route('https://pokeapi.co/api/v2/**',async route=>{
   const url=route.request().url(); requests.push(url);
   if(url.endsWith('/pokemon/slow-empty/')){emptyStarted();await emptyGate;return route.fulfill({json:Fixture.pokemon(25,'slow-empty')});}
   if(url.endsWith('/pokemon/pikachu/')){oldStarted();await oldGate;return route.fulfill({json:Fixture.pokemon(25,'pikachu')});}
   if(url.includes('/pokemon-species/')) return route.fulfill({json:{varieties:[]}});
   if(url.endsWith('/pokemon/missing-data/'))return route.fulfill({json:Fixture.pokemon(1,'missing-data')});
   if(url.endsWith('/pokemon/broken-image/'))return route.fulfill({json:Fixture.pokemon(2,'broken-image','http://localhost:8000/public/images/not-a-real-sprite.png')});
   return route.fulfill({json:Fixture.pokemon(6,'charizard','http://localhost:8000/public/images/missingno.png')});
  });
  await page.goto('http://localhost:8000/public/index.html');
  await page.evaluate(async()=>{
   const {PokeAPI}=await import('/src/Services/pokeapi.js');
   const {SearchView}=await import('/src/views/SearchView.js');
   const {DetailView}=await import('/src/views/DetailView.js');
   const {PokemonController}=await import('/src/Controllers/PokemonController.js');
   class ThemeStub{showPokemon(){}}
   const api=new PokeAPI();api.register('pokemon',`${api.baseUrl}pokemon/`);
   window.controller=new PokemonController(api,new SearchView(),new DetailView(),null,new ThemeStub());
   window.controller.init();
  });
  for(const query of ['-1','1.5']){
   await page.locator('#search-input').fill(query);await page.locator('#search-form button').click();
   assert.match(await page.locator('#results').textContent(),/heel.*nummer.*1/);
  }
  assert.equal(requests.length,0); console.log('PASS: invalid input makes zero API requests through the form');
  await page.locator('#search-input').fill('pikachu');await page.locator('#search-form button').click();await oldReady;
  assert.equal(await page.locator('#search-input').isEnabled(),true);
  assert.equal(await page.locator('#search-form button').isEnabled(),true);
  await page.locator('#search-input').fill('charizard');await page.locator('#search-form button').click();
  await page.waitForFunction(()=>document.querySelector('#results h3')?.textContent==='#6 charizard');
  releaseOld();
  await page.waitForFunction(()=>window.controller.api.cache.has('https://pokeapi.co/api/v2/pokemon/pikachu/'));
  assert.equal(await page.locator('#results h3').textContent(),'#6 charizard');
  console.log('PASS: last form submission wins after the old response arrives');
  await page.locator('#search-input').fill('slow-empty');await page.locator('#search-form button').click();await emptyReady;
  await page.locator('#search-input').fill('');await page.locator('#search-form button').click();
  const emptyMessage=await page.locator('#results').textContent();
  releaseEmpty();
  await page.waitForFunction(()=>window.controller.api.cache.has('https://pokeapi.co/api/v2/pokemon/slow-empty/'));
  assert.match(emptyMessage,/Vul een naam of nummer in/);
  assert.equal(await page.evaluate(()=>window.controller.pokemon),null);
  console.log('PASS: a real empty form submission supersedes a pending search');
  await page.locator('#search-input').fill('missing-data');await page.locator('#search-form button').click();
  await page.waitForFunction(()=>document.querySelector('#results h3')?.textContent==='#1 missing-data');
  await page.waitForFunction(()=>{const img=document.querySelector('#results img');return img?.complete&&img.naturalWidth===56;});
  assert.match(await page.locator('#results img').getAttribute('src'),/missingno\.png$/);
  assert.match(await page.locator('#results img').getAttribute('alt'),/MissingNo/);
  assert.equal(await page.locator('#results p').first().textContent(),'Type: Onbekend');
  assert.match(await page.locator('#detail').textContent(),/Vaardigheden: Onbekend/);
  assert.deepEqual(await page.locator('#detail dd').allTextContents(),['0','Onbekend','Onbekend','Onbekend']);
  assert.equal(await page.locator('[data-action="shiny"]').isDisabled(),true);
  assert.equal(await page.locator('[data-action="gender"]').isDisabled(),true);
  console.log('PASS: local MissingNo loads; unknown values and genuine zero display correctly');
  await page.setViewportSize({width:375,height:850});
  if(process.env.TEST_SCREENSHOT) await page.screenshot({path:process.env.TEST_SCREENSHOT,fullPage:true});
  await page.locator('#search-input').fill('broken-image');await page.locator('#search-form button').click();
  await page.waitForFunction(()=>document.querySelector('#results h3')?.textContent==='#2 broken-image');
  await page.waitForFunction(()=>{const img=document.querySelector('#results img');return img?.src.endsWith('/missingno.png')&&img.complete&&img.naturalWidth===56;});
  console.log('PASS: failed sprite requests fall back to the local MissingNo image');
  assert.deepEqual(errors,[]);console.log('PASS: no JavaScript page errors in the isolated requested flow');
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

