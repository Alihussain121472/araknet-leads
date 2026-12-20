const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
function load(file) {
 const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
 const mod = new Module(require('node:path').resolve(file), module);
 mod.paths = module.paths; mod._compile(code, file); return mod.exports;
}
const { createSession, validSession, validBasic, SESSION_SECONDS } = load('lib/session.ts');
const { oauthStatesMatch } = load('lib/oauth-state.ts');
const secret = 'test-only-password:unicode-\u2713';
test('valid sessions expire after seven days', () => {
 const now = 1800000000000, token = createSession(secret, now);
 assert.equal(validSession(token, secret, now), true);
 assert.equal(validSession(token, secret, now + SESSION_SECONDS * 1000), false);
});
test('tampered, malformed and wrong-password sessions fail closed', () => {
 const token = createSession(secret);
 for (const value of ['', undefined, 'NaN.x', token + '.extra', token + '0']) assert.equal(validSession(value, secret), false);
 assert.equal(validSession(token, 'different-password'), false);
 assert.equal(validSession(token, ''), false);
});
test('OAuth state comparison accepts only the expected non-empty state', () => {
 assert.equal(oauthStatesMatch('state-value', 'state-value'), true);
 assert.equal(oauthStatesMatch('state-value', 'another-state'), false);
 assert.equal(oauthStatesMatch('short', 'longer-state'), false);
 assert.equal(oauthStatesMatch('', ''), false);
});
test('Basic authentication supports colon and Unicode passwords', () => {
 const basic = value => 'Basic ' + Buffer.from(value).toString('base64');
 assert.equal(validBasic(basic('owner:' + secret), secret), true);
 assert.equal(validBasic(basic('admin:' + secret), secret), false);
 assert.equal(validBasic(basic('owner:'), ''), false);
});
const { auditAndScore } = load('lib/agent/scorer.ts');
test('scoring marks app status unverified and explains directory evidence', () => {
 const result = auditAndScore({ business_name: 'Test', industry: 'Restaurant' });
 assert.equal(result.has_app, null);
 assert.equal(result.website_status, 'no_website');
 assert.match(result.opportunity_reason, /verify manually/);
 assert.ok(result.opportunity_score >= 0 && result.opportunity_score <= 100);
});
const { databaseErrorMessage } = load('lib/database-error.ts');
test('database diagnostics distinguish configuration problems without leaking connection strings', () => {
 assert.match(databaseErrorMessage({code:18,message:'mongodb://secret'}),/credentials/);
 assert.match(databaseErrorMessage({name:'MongoServerSelectionError',message:'mongodb://secret'}),/Network Access/);
 assert.match(databaseErrorMessage({code:'ENOTFOUND'}),/resolved/);
 assert.match(databaseErrorMessage({name:'MongoParseError'}),/valid MongoDB/);
 assert.equal(databaseErrorMessage({message:'mongodb://secret'}).includes('secret'),false);
});
const { leadIntelligence, parseCampaignCities } = load('lib/lead-intelligence.ts');
test('prioritization is bounded and rewards usable contacts and review evidence', () => {
 const base={business_name:'Test Clinic',city:'Karachi',industry:'Clinic',website_status:'no_website',ai_automation_potential:95,lead_status:'new',created_at:new Date().toISOString(),suggested_services:['Online booking']};
 const sparse=leadIntelligence(base), rich=leadIntelligence({...base,phone:'+92 300 1234567',google_reviews_count:150,address:'Business road',google_maps_url:'https://maps.google.com'});
 assert.ok(rich.priority>sparse.priority); assert.ok(rich.priority<=100);assert.equal(rich.priority,Object.values(rich.breakdown).reduce((a,b)=>a+b,0));
 assert.equal(sparse.phone,false);assert.match(sparse.nextAction,/verify/);assert.match(rich.draft,/Do you already have one/);assert.match(rich.draft,/\[Your name\]/);
 assert.match(leadIntelligence({...base,lead_status:'won'}).nextAction,/onboarding/);
});
test('campaign city parser trims and deduplicates while preserving distinct targets',()=>{
 assert.deepEqual(parseCampaignCities(' Karachi, Lahore\nkarachi,, Islamabad '),['Karachi','Lahore','Islamabad']);
 assert.deepEqual(parseCampaignCities(' , \n'),[]);
});
test('industry normalization handles real directory categories',()=>{
 const {evaluateIndustry}=load('lib/agent/scorer.ts');
 assert.equal(evaluateIndustry('dentist').potential,95);
 assert.equal(evaluateIndustry('cafe').potential,90);
 assert.equal(evaluateIndustry('').potential,70);
});
