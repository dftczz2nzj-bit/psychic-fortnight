// Faune terrestre par province (id de région) : chaque espèce au plus UNE fois par province.
// Une espèce sans sprite est remplacée par son équivalent (ALIAS) ou ignorée ; les doublons sont écartés.
export const ALIAS = { dromadaire: 'chameau', chameau_bactriane: 'chameau', tigre_blanc: 'tigre', ours_brun: 'ours', cheval_przewalski: 'cheval', leopard_neiges: 'tigre', panthere_noire: 'tigre' };
export const SIZE = { elephant: 1.25, girafe: 1.25, hippopotame: 1.1, rhino: 1.15, yack: 1.1, gorille: 1, faisan: 0.7, paon: 0.75, cigogne: 0.75, flamant: 0.75, aigle: 0.8, cobra: 0.7, komodo: 0.8, oiseau_paradis: 0.7, grues: 0.9, singe: 0.85 };
export const FAUNE = {
  0: ['dromadaire', 'hyene', 'ane', 'flamant', 'crocodile'], 1: ['lion', 'girafe', 'autruche', 'hippopotame'], 2: ['elephant', 'girafe', 'hippopotame', 'gnou', 'guepard'],
  3: ['lion', 'zebre', 'babouin', 'gazelle', 'leopard'], 4: ['autruche', 'gazelle', 'guepard', 'antilope', 'dromadaire'], 5: ['elephant', 'zebre', 'gnou', 'rhino', 'lion'],
  6: ['dromadaire', 'onagre', 'hyene', 'gazelle'], 7: ['chameau', 'lion', 'gazelle', 'autruche', 'onagre'], 8: ['babouin', 'leopard', 'gazelle', 'chevre_montagne'],
  9: ['dromadaire', 'leopard', 'gazelle', 'antilope'], 10: ['lion', 'ane', 'gazelle', 'cigogne', 'sanglier'], 11: ['lion', 'onagre', 'sanglier', 'cigogne', 'buffle_eau'],
  12: ['loup', 'cerf', 'ours_brun', 'sanglier', 'aigle'], 13: ['ours_brun', 'loup', 'aigle', 'chevre_montagne', 'cerf'], 14: ['lion', 'onagre', 'leopard', 'gazelle', 'cheval'],
  15: ['chameau_bactriane', 'cheval', 'onagre', 'loup'], 16: ['chameau_bactriane', 'cheval', 'saiga', 'loup'], 17: ['cheval', 'saiga', 'loup', 'aigle', 'chameau_bactriane'],
  18: ['chameau_bactriane', 'cheval', 'argali', 'leopard_neiges'], 19: ['yack', 'antilope', 'leopard_neiges', 'argali'], 20: ['chameau_bactriane', 'cheval_przewalski', 'onagre', 'gazelle'],
  21: ['cheval_przewalski', 'loup', 'saiga', 'aigle', 'ours_brun'], 22: ['tigre', 'ours_brun', 'cerf_sika', 'grues', 'loup'], 23: ['tigre', 'grues', 'cerf_sika', 'sanglier'],
  24: ['cerf_sika', 'ours', 'grues', 'singe', 'sanglier'], 25: ['cheval', 'grues', 'loup', 'faisan'], 26: ['tigre', 'singe', 'faisan', 'buffle_eau'], 27: ['panda', 'singe', 'faisan', 'yack'],
  28: ['elephant', 'paon', 'singe', 'gaur', 'tigre'], 29: ['rhino', 'tigre', 'singe', 'paon', 'gaur'], 30: ['tigre', 'buffle_eau', 'singe', 'grues'], 31: ['elephant', 'tigre', 'crocodile', 'gaur', 'buffle_eau'],
  32: ['elephant', 'tigre', 'paon', 'cobra', 'singe'], 33: ['elephant', 'tigre', 'paon', 'cobra', 'rhino'], 34: ['tapir', 'tigre', 'elephant', 'singe', 'rhino'],
  35: ['orang_outan', 'tigre', 'rhino', 'elephant', 'tapir'], 36: ['rhino', 'tigre', 'paon', 'cerf', 'sanglier'], 37: ['orang_outan', 'rhino', 'crocodile', 'singe', 'elephant'],
  38: ['sanglier', 'singe', 'komodo', 'crocodile'], 39: ['buffle_eau', 'singe', 'crocodile', 'sanglier'], 40: ['cerf_sika', 'singe', 'faisan'], 41: ['casoar', 'oiseau_paradis', 'kangourou', 'crocodile'],
  42: ['ours_brun', 'renne', 'loup', 'lynx', 'aigle'], 43: ['onagre', 'leopard', 'cheval', 'gazelle', 'chameau'], 44: ['elephant', 'tigre', 'antilope', 'paon', 'rhino'],
  45: ['lion', 'antilope', 'zebu', 'buffle_eau', 'loup'], 46: ['chameau', 'antilope', 'paon', 'leopard', 'guepard'], 47: ['lion', 'antilope', 'paon', 'onagre', 'zebu'],
  48: ['tigre', 'antilope', 'singe', 'cerf', 'paon'], 49: ['leopard', 'antilope', 'singe', 'sanglier', 'gaur'], 50: ['elephant', 'tigre', 'paon', 'singe', 'zebu'],
  51: ['tigre', 'crocodile', 'rhino', 'buffle_eau', 'cobra'], 52: ['rhino', 'elephant', 'buffle_eau', 'gaur', 'tigre'], 53: ['elephant', 'tigre', 'cerf', 'gaur'],
  54: ['elephant', 'singe', 'paon', 'tigre', 'cobra'], 55: ['crocodile', 'chameau', 'antilope', 'onagre'], 56: ['markhor', 'leopard_neiges', 'ours', 'chevre_montagne', 'yack'],
  57: ['markhor', 'loup', 'cheval', 'leopard_neiges', 'chameau'], 58: ['chameau', 'onagre', 'leopard', 'chevre_montagne', 'lion'], 59: ['rhino', 'tigre', 'yack', 'leopard_neiges', 'chevre_montagne'],
  60: ['elephant', 'leopard', 'singe', 'paon', 'crocodile'], 61: ['yack', 'leopard_neiges', 'markhor', 'ours', 'argali'],
};

/** Nombre de provinces où vit chaque espèce : sert à placer d'abord les plus rares. */
export const RARETE = {}; for (const l of Object.values(FAUNE)) for (const k of new Set(l)) RARETE[k] = (RARETE[k] || 0) + 1;
