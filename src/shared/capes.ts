// Official Minecraft capes for the Wardrobe try-on. Just for your own screen: nothing changes on
// your account and nobody else sees it (Mojang's rules: official capes stay self-only).
// The pictures come straight from Mojang's texture server (textures.minecraft.net/texture/<key>).
// Texture ids from the Minecraft Wiki's cape pages (Dec 2026).

export interface OfficialCape {
  name: string
  /** Mojang's texture id */
  key: string
}

export const OFFICIAL_CAPES: readonly OfficialCape[] = [
  { name: 'Migrator', key: '2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933' },
  { name: 'Pan', key: '28de4a81688ad18b49e735a273e086c18f1e3966956123ccb574034c06f5d336' },
  {
    name: '15th Anniversary',
    key: 'cd9d82ab17fd92022dbd4a86cde4c382a7540e117fae7b9a2853658505a80625'
  },
  { name: 'Common', key: '5ec930cdd2629c8771655c60eebeb867b4b6559b0e6d3bc71c40c96347fa03f0' },
  { name: 'Vanilla', key: 'f9a76537647989f9a0b6d001e320dac591c359e9e61a31f4ce11c88f207f0ad4' },
  {
    name: 'Cherry Blossom',
    key: 'afd553b39358a24edfe3b8a9a939fa5fa4faa4d9a9c3d6af8eafb377fa05c2bb'
  },
  { name: 'Purple Heart', key: 'cb40a92e32b57fd732a00fc325e7afb00a7ca74936ad50d8e860152e482cfbde' },
  { name: 'Follower’s', key: '569b7f2a1d00d26f30efe3f9ab9ac817b1e6d35f4f3cfb0324ef2d328223d350' },
  { name: 'Menace', key: 'dbc21e222528e30dc88445314f7be6ff12d3aeebc3c192054fba7e3b3f8c77b1' },
  { name: 'Aurora', key: '7c418dfbd37412a55e9f1425c9807a591ad10cf71b1edb576a587be9114c277f' },
  { name: 'Copper', key: '5e6f3193e74cd16cdd6637d9bae5484e3a37ff2a14c2d157c659a07810b1bdca' },
  { name: 'Home', key: '1de21419009db483900da6298a1e6cbf9f1bc1523a0dcdc16263fab150693edd' },
  {
    name: 'Mojang Office',
    key: '5c29410057e32abec02d870ecb52ec25fb45ea81e785a7854ae8429d7236ca26'
  },
  { name: 'Builder', key: '2c579968c64c1719740fd8c2a451461879b238002574fce48f7d1a7c36a1c7d4' },
  { name: 'Founder’s', key: '99aba02ef05ec6aa4d42db8ee43796d6cd50e4b2954ab29f0caeb85f96bf52a1' },
  { name: 'Yearn', key: '308b32a9e303155a0b4262f9e5483ad4a22e3412e84fe8385a0bdd73dc41fa89' },
  { name: 'Zombie Horse', key: 'a3f6e4f14801f3ea55e3d95b9b4ef3b5e8802d947f669de93d6ec4b9354a436b' },
  {
    name: 'MCC 15th Year',
    key: '56c35628fe1c4d59dd52561a3d03bfa4e1a76d397c8b9c476c2f77cb6aebb1df'
  }
]

export const isOfficialCapeKey = (value: unknown): value is string =>
  typeof value === 'string' && OFFICIAL_CAPES.some((c) => c.key === value)

/** A cape ready to show: its picture is a data URL Firefly fetched from Mojang. */
export interface CatalogCape extends OfficialCape {
  image: string
}
