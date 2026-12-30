// 100 fresh unique dummy DCM records (zero names reused from reference CSV)
export const DCM_SOURCE_META = {
  sourceFile: 'dummy-fresh-100',
  projectName: 'Demo DCM Network',
  totalRawRows: 0,
  uniqueDcmCount: 100,
  dateFrom: null,
  dateTo: null,
  dateCount: 0,
};

export const INITIAL_FCS = [
  {
    "id": "FC001",
    "name": "Demo FC - North Zone",
    "cluster": "North Cluster",
    "phone": "+91 90000 10001",
    "email": "fc.north@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "FC002",
    "name": "Demo FC - South Zone",
    "cluster": "South Cluster",
    "phone": "+91 90000 10002",
    "email": "fc.south@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "FC003",
    "name": "Demo FC - East Zone",
    "cluster": "East Cluster",
    "phone": "+91 90000 10003",
    "email": "fc.east@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "FC004",
    "name": "Demo FC - West Zone",
    "cluster": "West Cluster",
    "phone": "+91 90000 10004",
    "email": "fc.west@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z"
  }
];

export const INITIAL_FES = [
  {
    "id": "FE001",
    "userId": "USR002",
    "name": "Arjun Mehta (Demo FE 1)",
    "username": "fe1",
    "fcId": "FC001",
    "phone": "+91 90000 20001",
    "email": "fe1@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "FE002",
    "userId": "USR003",
    "name": "Neha Kulkarni (Demo FE 2)",
    "username": "fe2",
    "fcId": "FC002",
    "phone": "+91 90000 20002",
    "email": "fe2@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "FE003",
    "userId": "USR004",
    "name": "Rohan Desai (Demo FE 3)",
    "username": "fe3",
    "fcId": "FC003",
    "phone": "+91 90000 20003",
    "email": "fe3@demo-dcm.local",
    "status": "Active",
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  }
];

export const INITIAL_DCMS = [
  {
    "id": "DCM001",
    "name": "Dummy DCM 001 - Amber Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 001",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM002",
    "name": "Dummy DCM 002 - Amber Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 002",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM003",
    "name": "Dummy DCM 003 - Amber Valley",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 003",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM004",
    "name": "Dummy DCM 004 - Amber Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 004",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM005",
    "name": "Dummy DCM 005 - Amber Heights",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 005",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM006",
    "name": "Dummy DCM 006 - Amber Crest",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 006",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM007",
    "name": "Dummy DCM 007 - Amber Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 007",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM008",
    "name": "Dummy DCM 008 - Amber Plains",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 008",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM009",
    "name": "Dummy DCM 009 - Amber Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 009",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM010",
    "name": "Dummy DCM 010 - Amber Point",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 010",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM011",
    "name": "Dummy DCM 011 - Banyan Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 011",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM012",
    "name": "Dummy DCM 012 - Banyan Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 012",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM013",
    "name": "Dummy DCM 013 - Banyan Valley",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 013",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM014",
    "name": "Dummy DCM 014 - Banyan Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 014",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM015",
    "name": "Dummy DCM 015 - Banyan Heights",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 015",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM016",
    "name": "Dummy DCM 016 - Banyan Crest",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 016",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM017",
    "name": "Dummy DCM 017 - Banyan Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 017",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM018",
    "name": "Dummy DCM 018 - Banyan Plains",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 018",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM019",
    "name": "Dummy DCM 019 - Banyan Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 019",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM020",
    "name": "Dummy DCM 020 - Banyan Point",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 020",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM021",
    "name": "Dummy DCM 021 - Cedar Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 021",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM022",
    "name": "Dummy DCM 022 - Cedar Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 022",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM023",
    "name": "Dummy DCM 023 - Cedar Valley",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 023",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM024",
    "name": "Dummy DCM 024 - Cedar Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 024",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM025",
    "name": "Dummy DCM 025 - Cedar Heights",
    "projectName": "Demo DCM Network",
    "cluster": "North Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 025",
    "fcId": "FC001",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM026",
    "name": "Dummy DCM 026 - Cedar Crest",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 026",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM027",
    "name": "Dummy DCM 027 - Cedar Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 027",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM028",
    "name": "Dummy DCM 028 - Cedar Plains",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 028",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM029",
    "name": "Dummy DCM 029 - Cedar Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 029",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM030",
    "name": "Dummy DCM 030 - Cedar Point",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 030",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM031",
    "name": "Dummy DCM 031 - Delta Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 031",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM032",
    "name": "Dummy DCM 032 - Delta Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 032",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM033",
    "name": "Dummy DCM 033 - Delta Valley",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 033",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM034",
    "name": "Dummy DCM 034 - Delta Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 034",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM035",
    "name": "Dummy DCM 035 - Delta Heights",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 035",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM036",
    "name": "Dummy DCM 036 - Delta Crest",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 036",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM037",
    "name": "Dummy DCM 037 - Delta Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 037",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM038",
    "name": "Dummy DCM 038 - Delta Plains",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 038",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM039",
    "name": "Dummy DCM 039 - Delta Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 039",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM040",
    "name": "Dummy DCM 040 - Delta Point",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 040",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM041",
    "name": "Dummy DCM 041 - Emerald Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 041",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM042",
    "name": "Dummy DCM 042 - Emerald Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 042",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM043",
    "name": "Dummy DCM 043 - Emerald Valley",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 043",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM044",
    "name": "Dummy DCM 044 - Emerald Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 044",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM045",
    "name": "Dummy DCM 045 - Emerald Heights",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 045",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM046",
    "name": "Dummy DCM 046 - Emerald Crest",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 046",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM047",
    "name": "Dummy DCM 047 - Emerald Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 047",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM048",
    "name": "Dummy DCM 048 - Emerald Plains",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 048",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM049",
    "name": "Dummy DCM 049 - Emerald Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 049",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM050",
    "name": "Dummy DCM 050 - Emerald Point",
    "projectName": "Demo DCM Network",
    "cluster": "South Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 050",
    "fcId": "FC002",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM051",
    "name": "Dummy DCM 051 - Flint Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 051",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM052",
    "name": "Dummy DCM 052 - Flint Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 052",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM053",
    "name": "Dummy DCM 053 - Flint Valley",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 053",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM054",
    "name": "Dummy DCM 054 - Flint Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 054",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM055",
    "name": "Dummy DCM 055 - Flint Heights",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 055",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM056",
    "name": "Dummy DCM 056 - Flint Crest",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 056",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM057",
    "name": "Dummy DCM 057 - Flint Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 057",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM058",
    "name": "Dummy DCM 058 - Flint Plains",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 058",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM059",
    "name": "Dummy DCM 059 - Flint Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 059",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM060",
    "name": "Dummy DCM 060 - Flint Point",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 060",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM061",
    "name": "Dummy DCM 061 - Garnet Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 061",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM062",
    "name": "Dummy DCM 062 - Garnet Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 062",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM063",
    "name": "Dummy DCM 063 - Garnet Valley",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 063",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM064",
    "name": "Dummy DCM 064 - Garnet Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 064",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM065",
    "name": "Dummy DCM 065 - Garnet Heights",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 065",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM066",
    "name": "Dummy DCM 066 - Garnet Crest",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 066",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM067",
    "name": "Dummy DCM 067 - Garnet Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 067",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM068",
    "name": "Dummy DCM 068 - Garnet Plains",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 068",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM069",
    "name": "Dummy DCM 069 - Garnet Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 069",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM070",
    "name": "Dummy DCM 070 - Garnet Point",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 070",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM071",
    "name": "Dummy DCM 071 - Harbor Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 071",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM072",
    "name": "Dummy DCM 072 - Harbor Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 072",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM073",
    "name": "Dummy DCM 073 - Harbor Valley",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 073",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM074",
    "name": "Dummy DCM 074 - Harbor Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 074",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM075",
    "name": "Dummy DCM 075 - Harbor Heights",
    "projectName": "Demo DCM Network",
    "cluster": "East Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 075",
    "fcId": "FC003",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM076",
    "name": "Dummy DCM 076 - Harbor Crest",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 076",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM077",
    "name": "Dummy DCM 077 - Harbor Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 077",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM078",
    "name": "Dummy DCM 078 - Harbor Plains",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 078",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM079",
    "name": "Dummy DCM 079 - Harbor Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 079",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM080",
    "name": "Dummy DCM 080 - Harbor Point",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 080",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM081",
    "name": "Dummy DCM 081 - Indigo Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 081",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM082",
    "name": "Dummy DCM 082 - Indigo Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 082",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM083",
    "name": "Dummy DCM 083 - Indigo Valley",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 083",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM084",
    "name": "Dummy DCM 084 - Indigo Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 084",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM085",
    "name": "Dummy DCM 085 - Indigo Heights",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 085",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM086",
    "name": "Dummy DCM 086 - Indigo Crest",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 086",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM087",
    "name": "Dummy DCM 087 - Indigo Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 087",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM088",
    "name": "Dummy DCM 088 - Indigo Plains",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 088",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM089",
    "name": "Dummy DCM 089 - Indigo Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 089",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM090",
    "name": "Dummy DCM 090 - Indigo Point",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 090",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM091",
    "name": "Dummy DCM 091 - Juniper Meadow",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector A",
    "village": "Demo Village 091",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM092",
    "name": "Dummy DCM 092 - Juniper Ridge",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector B",
    "village": "Demo Village 092",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM093",
    "name": "Dummy DCM 093 - Juniper Valley",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector C",
    "village": "Demo Village 093",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM094",
    "name": "Dummy DCM 094 - Juniper Orchard",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector D",
    "village": "Demo Village 094",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM095",
    "name": "Dummy DCM 095 - Juniper Heights",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector E",
    "village": "Demo Village 095",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM096",
    "name": "Dummy DCM 096 - Juniper Crest",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector F",
    "village": "Demo Village 096",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM097",
    "name": "Dummy DCM 097 - Juniper Gardens",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector G",
    "village": "Demo Village 097",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM098",
    "name": "Dummy DCM 098 - Juniper Plains",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector H",
    "village": "Demo Village 098",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM099",
    "name": "Dummy DCM 099 - Juniper Crossing",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector I",
    "village": "Demo Village 099",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  },
  {
    "id": "DCM100",
    "name": "Dummy DCM 100 - Juniper Point",
    "projectName": "Demo DCM Network",
    "cluster": "West Cluster",
    "subCluster": "Sector J",
    "village": "Demo Village 100",
    "fcId": "FC004",
    "feId": "FE001",
    "status": "Active",
    "initialOpeningBalances": {
      "RM001": 0
    },
    "initialSfgOpeningBalances": {},
    "createdAt": "2026-12-01T08:00:00.000Z",
    "updatedAt": "2026-12-01T08:00:00.000Z"
  }
];
