const fs = require('fs');

// Read as UTF-8 to get the actual content
const en = JSON.parse(fs.readFileSync('src/i18n/locales/en.json', 'utf8'));

// Fix the specific mojibake values by setting correct Unicode
en.language.uk = 'Українська';
en.common.update = '\u21bb Refresh';
en.market.refresh = '\u21bb Refresh';
en.marketOverview.refresh = '\u21bb Refresh';
en.portfolio.details = 'Details \u2192';
en.home.subtitle = 'Track assets, analyze profits and control risks \u2014 all in one place.';
en.about.heroDesc = 'CryptoMetrics is a professional platform for crypto traders and investors. It helps to effectively track, analyze, and manage digital assets \u2014 all in one place, with built-in AI analysis.';
en.auth.passwordPlaceholder = '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';
en.auth.errors.enterNickname = '\u274c Enter a nickname';
en.auth.errors.emailInUse = '\u274c This email is already registered';
en.auth.errors.weakPassword = '\u274c Password must be at least 6 characters';
en.auth.errors.wrongCredentials = '\u274c Invalid email or password';
en.auth.errors.googleError = '\u274c Google error: ';
en.profile.changeEmail = '\u2709\ufe0f Change email';
en.profile.changePassword = '\ud83d\udd11 Change password';
en.profile.authRequired = '\ud83d\udd12 Authorization required';
en.profile.accountStatus = '\ud83d\udcca Account Status';
en.home.overallStats = '\ud83d\udcca Overall Statistics';
en.home.newsTitle = '\ud83d\udcb0 Crypto News';
en.home.newsReadMore = 'Read original \u2192';
en.analytics.bestCoin = '\ud83c\udfc6 Best Performing Coin';
en.analytics.worstCoin = '\ud83d\udcc9 Worst Performing Coin';
en.analytics.lineTitle = '\ud83d\udcc8 Investment Dynamics Over Time';
en.analytics.pieTitle = '\ud83d\udcb0 Distribution by Current Value';
en.analytics.doughnutTitle = '\ud83d\udce6 Distribution by Investment Amount';
en.analytics.barTitle = '\ud83d\udcca Comparison: Invested vs Current Value';
en.analytics.totalRoi = '\ud83d\udcc8 Total ROI';
en.analytics.dominance = '\ud83d\udc51 Portfolio Dominance';
en.analytics.riskTitle = '\ud83d\udce1 Portfolio Risk';
en.analytics.categoryTitle = '\ud83c\udfaf Category Diversification';
en.analytics.aiTitle = '\ud83e\udd16 AI Advisor';
en.analytics.correlationTitle = '\ud83d\udd17 BTC Correlation';
en.analytics.allTimeTitle = 'All-Time Account Statistics';
en.help.howToStart = '\ud83d\ude80 Getting Started';
en.help.faqTitle = '\u2753 Frequently Asked Questions (FAQ)';
en.help.pnlFormulaTitle = '\ud83d\udcdd Calculation Formulas';
en.help.pnlFormula1 = 'Unrealized PNL = (Current Price \u2212 Avg. Buy Price) \u00d7 Quantity';
en.help.pnlFormula2 = 'PNL% = (PNL / Total Invested) \u00d7 100%';
en.help.riskFormula = 'Risk Score = \u03a3 (coin_risk_score \u00d7 portfolio_share)';
en.help.pnlFormulaNote = '* Current price is fetched in real time from CoinGecko API. Risk scores are based on historical volatility data.';
en.help.contacts = '\ud83d\udcec Support Contacts';
en.help.aiTitle = '\ud83e\udd16 AI Advisor \u2014 Powered by Groq';
en.help.aiDesc = "In the Portfolio Analytics section there is an AI Advisor block powered by the real LLaMA 3 neural network (Groq API). Press the 'Generate AI Analysis' button \u2014 the AI will analyze your portfolio and give 2\u20133 professional recommendations in your language.";
en.about.feat8Desc = 'Portfolio Risk Score (1\u2013100), BTC correlation analysis, and category diversification chart.';
en.about.aiTitle = 'AI Advisor \u2014 Powered by Groq';
en.about.aiDesc = 'CryptoMetrics uses a real LLaMA 3 neural network (via Groq API) to analyze your portfolio. The AI evaluates risk level, diversification, PNL dynamics and gives 2\u20133 professional investment recommendations in your language.';
en.history.buy = '\ud83d\udce5 Buy';
en.history.sell = '\ud83d\udce4 Sell';
en.history.allCoins = '\ud83c\udf0d All coins';

const out = JSON.stringify(en, null, 2);
try {
  JSON.parse(out);
  fs.writeFileSync('src/i18n/locales/en.json', out, 'utf8');
  const check = JSON.parse(fs.readFileSync('src/i18n/locales/en.json','utf8'));
  console.log('SUCCESS');
  console.log('language.uk:', check.language.uk);
  console.log('common.update:', check.common.update);
  console.log('auth.errors.enterNickname:', check.auth.errors.enterNickname);
  console.log('about.metricAssets:', check.about.metricAssets);
} catch(e) {
  console.error('ERROR:', e.message);
}
