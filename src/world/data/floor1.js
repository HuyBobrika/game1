// номер, модуль, x1, z1, x2, z2, высота, плитка, цвет света, цвет дымки
const W = 0xf1f5ef, Y = 0xffe6b0, G = 0xd8f4cc, B = 0xbfe2ff;
export const ROOMS = [
  ['101','sportPool',0,0,12,18,4.2,'white',Y,0x2b2e20], ['102','pillarPools',12,0,24,14,4.5,'white',W,0x343a38],
  ['103','corridor',18,14,20,26,3,'white',W,0x1c201e], ['104','floodedCorridor',18,26,21,40,3,'teal',B,0x13303a],
  ['105','floodedRoom',12,40,22,50,4,'white',Y,0x34301c], ['106','laneHall',-18,40,12,49,4,'white',G,0x222e1c],
  ['107','archGallery',2,18,9,40,6,'cream',Y,0x3a3018], ['108','mistArch',-12,20,2,36,8,'white',B,0x6d858a],
  ['109','lockerRoom',12,14,18,22,3,'white',W,0x262a29], ['110','showers',14,22,18,30,3,'blue',W,0x1d282c],
  ['111','corridor111',9,30,18,33,3,'white',Y,0x2a2416], ['112','stairsFromWater',22,36,30,56,6,'yellow',G,0x2c3a1e],
  ['113','roundPool',-22,22,-12,32,4,'white',W,0x2a3030], ['114','windowHall',-32,16,-22,38,5,'big',Y,0x6a6040],
  ['123','lockerPool',9,33,18,40,4,'white',Y,0x2a2a1c]
];
export const EDGES = '101-102-103-104-105-106-107-101 102-109-110-111-123-106 107-108-113-114 105-112';
