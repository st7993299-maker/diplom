// coinMap.js — словник для конвертації назви монети (як збережено в базі)
// у CoinGecko API ID. Раніше цей код дублювався в Assets.js та History.js.
// Тепер він в одному місці — зручно оновлювати.

export const COIN_ID_MAP = {
  'Bitcoin':            'bitcoin',
  'Ethereum':           'ethereum',
  'Tether':             'tether',
  'BNB':                'binancecoin',
  'Solana':             'solana',
  'USD Coin':           'usd-coin',
  'XRP':                'ripple',
  'Dogecoin':           'dogecoin',
  'Cardano':            'cardano',
  'TRON':               'tron',
  'Avalanche':          'avalanche-2',
  'Polkadot':           'polkadot',
  'Chainlink':          'chainlink',
  'Litecoin':           'litecoin',
  'Stellar':            'stellar',
  'Monero':             'monero',
  'Uniswap':            'uniswap',
  'Cosmos':             'cosmos',
  'Ethereum Classic':   'ethereum-classic',
  'Algorand':           'algorand',
  'VeChain':            'vechain',
  'Filecoin':           'filecoin',
  'NEAR Protocol':      'near',
  'Aptos':              'aptos',
  'Arbitrum':           'arbitrum',
  'Optimism':           'optimism',
};

// Допоміжна функція: отримати CoinGecko ID за назвою монети.
// Якщо монети немає в словнику — використовуємо назву в нижньому регістрі.
export function getCoinId(coinName) {
  return COIN_ID_MAP[coinName] || coinName.toLowerCase();
}
