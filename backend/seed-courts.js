
const sequelize = require('./src/config/database');
const { PickleballCourt } = require('./src/models');

const courts = [
  {
    name: "Linkers Pickleball Court",
    address: "8V6P+39Q, Guadalupe, Cebu City, 6000 Cebu",
    latitude: 10.31040943411851,
    longitude: 123.88595108465438,
    status: "active"
  },
  {
    name: "IT Park Pickleball Court",
    address: "8WM5+PV6, Apas, Cebu City, 6000 Cebu",
    latitude: 10.334515227927984,
    longitude: 123.9096726153456,
    status: "active"
  },
  {
    name: "Paddle Ground Pickleball Court Cebu",
    address: "Lot 10310-B and C, Alfonso A. Arcilla St., Sitio Ylaya, Talamban, Cebu City, 6000 Cebu",
    latitude: 10.373051860528857,
    longitude: 123.92503304232721,
    status: "active"
  },
  {
    name: "Paddlestack Pickleball Courts",
    address: "Lahug-Guadalupe Road, A. Villalon Drv, Cebu City, 6000 Cebu",
    latitude: 10.327520757852147,
    longitude: 123.89040141534556,
    status: "active"
  },
  {
    name: "DULA Pickleball Courts",
    address: "8W7H+WGH, F.E. Zuellig Avenue, Mandaue, Cebu",
    latitude: 10.316267766566137,
    longitude: 123.92869942146629,
    status: "active"
  },
  {
    name: "SweetSpot Pickleball Courts CEBU",
    address: "HVG IT Park, Mandaue, Cebu",
    latitude: 10.318783130228885,
    longitude: 123.92128254626755,
    status: "active"
  },
  {
    name: "PUMPD Pickleball Cebu",
    address: "Warehouse Unit 3, Prosperity Center Compound, Lopez Jaena St., Subangdaku, Mandaue, 6014 Cebu",
    latitude: 10.325912841994997,
    longitude: 123.9262839989743,
    status: "active"
  },
  {
    name: "The Courts of Cebu",
    address: "Pres. Magsaysay St., Cebu City, 6000 Cebu",
    latitude: 10.330130341992346,
    longitude: 123.91801629146086,
    status: "active"
  },
  {
    name: "AfterHours Pickleball",
    address: "C3, J.King Warehouse Complex, Coast Pacific Rd., Cebu City, 6000 Cebu",
    latitude: 10.338966824915152,
    longitude: 123.91526038894897,
    status: "active"
  },
  {
    name: "BRB Pickle Pickleball Courts",
    address: "8WPF+MHF, Hernan Cortes St., Mandaue, Cebu",
    latitude: 10.339368477324175,
    longitude: 123.92485501250886,
    status: "active"
  },
  {
    name: "Rallyhub Pickleball",
    address: "H. Borgonia St., Mabolo, Cebu City, 6000 Cebu",
    latitude: 10.315314278518033,
    longitude: 123.91245509771139,
    status: "active"
  },
  {
    name: "New Oriental Pickleball",
    address: "1280 M. J. Cuenco Ave., Carrera, Cebu City, 6000 Cebu",
    latitude: 10.311099389248447,
    longitude: 123.90842803965212,
    status: "active"
  },
  {
    name: "SOotK Pickleball Hub",
    address: "Siakoy Street, Lahug, Cebu City, 6000 Cebu",
    latitude: 10.335797836496749,
    longitude: 123.90037392363504,
    status: "active"
  },
  {
    name: "HQ Pickleball Cebu",
    address: "8WF4+43F, Archbishop Reyes Ave., Cebu City, 6000 Cebu",
    latitude: 10.324671131086959,
    longitude: 123.90431529960793,
    status: "active"
  },
  {
    name: "VELOCITY PICKLEBALL HUB",
    address: "Behind QC Pavilion, Gorordo Ave., Cebu City, 6000 Cebu",
    latitude: 10.318082427639858,
    longitude: 123.8995424484948,
    status: "active"
  },
  {
    name: "Piknik Premier Pickleball",
    address: "15 A. Abellana Ext., Cebu City, 6000 Cebu",
    latitude: 10.32511305815257,
    longitude: 123.88760418179247,
    status: "active"
  },
  {
    name: "Nomads Pickleball",
    address: "070 R. Duterte St., Cebu City, 6000 Cebu",
    latitude: 10.308186322092492,
    longitude: 123.87643891551295,
    status: "active"
  },
  {
    name: "Net and Paddle Pickleball Club",
    address: "101 Tupas St., Cebu City, 6000 Cebu",
    latitude: 10.293549609951391,
    longitude: 123.88958320846427,
    status: "active"
  },
  {
    name: "Thirsty Pickle (SM Seaside Pickleball)",
    address: "SM Seaside City, City Wing, Cebu South Coastal Rd., Cebu City, 6000 Cebu",
    latitude: 10.283423815848389,
    longitude: 123.8798014087776,
    status: "active"
  },
  {
    name: "Prime Rally PH",
    address: "1221 L. Gabuya St., Cebu City, 6000 Cebu",
    latitude: 10.27841092628651,
    longitude: 123.86156242865468,
    status: "active"
  },
  {
    name: "DINK CITY CEBU",
    address: "V.H. Garces St., Talisay, 6000 Cebu",
    latitude: 10.265010925973941,
    longitude: 123.85517577698259,
    status: "active"
  },
  {
    name: "MYM Sports Hub",
    address: "G Ouano St., Opao, Mandaue, 6014 Cebu",
    latitude: 10.328309721121895,
    longitude: 123.95733924400912,
    status: "active"
  },
  {
    name: "Dink Like David",
    address: "863B G Ouano St., Barangay Umapad, Mandaue, 6014 Cebu",
    latitude: 10.332739833879414,
    longitude: 123.9513951390801,
    status: "active"
  },
  {
    name: "Kitchenline Pickleball Center",
    address: "A. Soriano Ave., Mandaue, Cebu",
    latitude: 10.324237703269372,
    longitude: 123.94479508738348,
    status: "active"
  },
  {
    name: "The Pickle Point Cebu",
    address: "Centro, Mandaue, Cebu",
    latitude: 10.327545738338587,
    longitude: 123.94331762830097,
    status: "active"
  },
  {
    name: "SideOut Premier Pickleball - Cebu",
    address: "8WQX+JP7, Marciano Quizon, Mandaue, Cebu",
    latitude: 10.340276336272417,
    longitude: 123.94892178422461,
    status: "active"
  },
  {
    name: "Pickaball Sports Center",
    address: "8WVV+VXC, PC Street, Mandaue, Cebu",
    latitude: 10.345388478407955,
    longitude: 123.94555929053907,
    status: "active"
  },
  {
    name: "Mandaue Pickle Hub",
    address: "Hi-way Pakna-an, 414 Rizal St., Mandaue, 6014 Cebu",
    latitude: 10.34679179698393,
    longitude: 123.94831042177572,
    status: "active"
  },
  {
    name: "Opengrounds Pickleball Cebu | AvantiPH",
    address: "8XW3+992, S.E. Jayme Street, Zone Sikwa Road, Mandaue, Cebu",
    latitude: 10.34729298067901,
    longitude: 123.95360889646962,
    status: "active"
  },
  {
    name: "Pickle at The Kiln",
    address: "Hernan Cortes St., Banilad, Mandaue, 6014 Cebu",
    latitude: 10.336617595384952,
    longitude: 123.92365213545756,
    status: "active"
  },
  {
    name: "The Winning Grounds Pickleball",
    address: "Herces Drive, A. S. Fortuna St., Banilad, Mandaue, Cebu",
    latitude: 10.341278723733915,
    longitude: 123.92757504476982,
    status: "active"
  },
  {
    name: "STATE OF MIND PICKLEBALL",
    address: "8WRF+7V9, Hernan Cortes St., Mandaue, Cebu",
    latitude: 10.341479200823073,
    longitude: 123.92543527608838,
    status: "active"
  },
  {
    name: "North Point Pickleball Court",
    address: "8WWP+2QX, Maguikay, Mandaue, Cebu",
    latitude: 10.345939782958562,
    longitude: 123.9372040035938,
    status: "active"
  },
  {
    name: "SPEED PICKLEBALL CENTER",
    address: "8WQ9+4H4, Elias V. Espina St., Mandaue, Cebu",
    latitude: 10.339123586858367,
    longitude: 123.91947449217179,
    status: "active"
  },
  {
    name: "88th Pickleclub",
    address: "686 Gov. M. Cuenco Ave., Cebu City, 6000 Cebu",
    latitude: 10.328798772905573,
    longitude: 123.90979458642721,
    status: "active"
  },
  {
    name: "Pickl Cebu",
    address: "8G's Compound, Elias Cortes St., Mandaue, Cebu",
    latitude: 10.358068236332704,
    longitude: 123.92512959501728,
    status: "active"
  },
  {
    name: "POWERPLAY CEBU",
    address: "P. Sanchez, Pagsabungan, Mandaue, 6014 Cebu",
    latitude: 10.355984600590848,
    longitude: 123.94640345230002,
    status: "active"
  },
  {
    name: "Side-out Pickleball Center",
    address: "H. Abellana St., Pagsabungan, Mandaue, 6014 Cebu",
    latitude: 10.365298099351305,
    longitude: 123.94417571810739,
    status: "active"
  },
  {
    name: "VYBE Picklehaus",
    address: "9W5M+5VW, Arrowgo Logistics, B. Suico, Mandaue, 6014 Cebu",
    latitude: 10.358808179099666,
    longitude: 123.93744967463411,
    status: "active"
  },
  {
    name: "Court District Cebu",
    address: "Building 2, HAS Building, Tingub, P. Sanchez / Pagsabungan Rd., Mandaue, 6014 Cebu",
    latitude: 10.360746740755626,
    longitude: 123.93684990002953,
    status: "active"
  },
  {
    name: "KITTENLINE PICKLEBALL COURT",
    address: "9WCG+84P, Psalm St., Tintay, Cebu City, Cebu",
    latitude: 10.371408615613609,
    longitude: 123.92643952668918,
    status: "active"
  },
  {
    name: "Paduwa Pickle Club",
    address: "9XV6+7F9, Diversion Road, Consolacion, Cebu",
    latitude: 10.397043402298706,
    longitude: 123.96241139609225,
    status: "active"
  },
  {
    name: "Paddle Nest Cebu",
    address: "8WQM+V9C, Sacris Rd., Mandaue, Cebu",
    latitude: 10.341876727854475,
    longitude: 123.93322284599402,
    status: "active"
  },
  {
    name: "Kabajar Pickleball Court",
    address: "8VCM+75M, Cebu City, 6000 Cebu",
    latitude: 10.32336911046496,
    longitude: 123.88179972307302,
    status: "active"
  },
  {
    name: "Kenzo Pickleball Court- Pajo",
    address: "Maximo V. Patalinjug Jr. Ave., Pajo, Lapu-Lapu, 6015 Cebu",
    latitude: 10.314519378441696,
    longitude: 123.96005068234803,
    status: "active"
  },
  {
    name: "the pickle grounds",
    address: "8X65+XWJ, MV Patalinghug Ave., Lapu-Lapu, 6015 Cebu",
    latitude: 10.312470077159116,
    longitude: 123.95974920190355,
    status: "active"
  },
  {
    name: "Pickle Pajo",
    address: "809 Pajo St., Lapu-Lapu, Cebu",
    latitude: 10.312119537445984,
    longitude: 123.95865290937807,
    status: "active"
  },
  {
    name: "Opon Pickle & Foodpark",
    address: "Humay-Humay Rd., Lapu-Lapu, Cebu",
    latitude: 10.31128363347846,
    longitude: 123.95824179968103,
    status: "active"
  },
  {
    name: "Pickle and Pints Sports Center",
    address: "Pajo St., Lapu-Lapu, 6015 Cebu",
    latitude: 10.310205044435483,
    longitude: 123.9586803166912,
    status: "active"
  },
  {
    name: "The Pickle Park at Mactan",
    address: "Across Humay-Humay Road, Marigold, Lapu-Lapu, 6015 Cebu",
    latitude: 10.308614118855049,
    longitude: 123.95942031414592,
    status: "active"
  },
  {
    name: "Dink Island Pickleball Mactan",
    address: "7XP8+X2X, Pak-Pakan Rd., Lapu-Lapu, Cebu",
    latitude: 10.288856027333575,
    longitude: 123.96482278575166,
    status: "active"
  },
  {
    name: "Sunset Pickleball",
    address: "Parking Lot of Gaisano Savers Mart, Basak, Lapu-Lapu, 6015 Cebu",
    latitude: 10.291870486752202,
    longitude: 123.96840801264798,
    status: "active"
  },
  {
    name: "Sidequest Pickleball Courts",
    address: "7XVF+88V, Kagudoy Road, Lapu-Lapu, Cebu",
    latitude: 10.294949053881062,
    longitude: 123.97381844596428,
    status: "active"
  },
  {
    name: "Dream Shot Pickleball Court",
    address: "Marigondon, behind Marigondon Church, St. Joseph, Lapu-Lapu, 6015 Cebu",
    latitude: 10.277631723200269,
    longitude: 123.97147175199578,
    status: "active"
  },
  {
    name: "Spins Pickleball",
    address: "Fuentes Rd., Lapu-Lapu, Cebu",
    latitude: 10.291075089599506,
    longitude: 123.98232640012571,
    status: "active"
  },
  {
    name: "CVD PICKLEBALL COURT of LAPU-LAPU City",
    address: "Fuentes Rd., Lapu-Lapu, 6015 Cebu",
    latitude: 10.29134475356955,
    longitude: 123.98051751745872,
    status: "active"
  },
  {
    name: "Zions Pickleball",
    address: "Celadon Town, Lapu-Lapu, 6015 Cebu",
    latitude: 10.295821141803566,
    longitude: 123.986601940975,
    status: "active"
  },
  {
    name: "Supreme Pickleball Court",
    address: "In front of Camella Homes, Sitio Kalubihan 1, Pajac, Lapu-Lapu, Cebu",
    latitude: 10.302670432149501,
    longitude: 123.9816138099237,
    status: "active"
  },
  {
    name: "Hangar Pickleball Club",
    address: "Hangar, Back Gate - Deca 4, General Aviation Rd., Lapu-Lapu, 6015 Cebu",
    latitude: 10.308926346870122,
    longitude: 123.98446417058639,
    status: "active"
  },
  {
    name: "PukaHub Pickleball Court",
    address: "Bankal, Lapu-Lapu, 6015 Cebu",
    latitude: 10.308279189044216,
    longitude: 123.98868489680939,
    status: "active"
  },
  {
    name: "NiceServe Pickleball Court",
    address: "Godinez Residence, 1224 Bankal-Mahayahay-Soong Rd., Lapu-Lapu, 6015 Cebu",
    latitude: 10.305528753452956,
    longitude: 123.99274117915355,
    status: "active"
  },
  {
    name: "BTC Pickleball Lapu-lapu",
    address: "1851 Pool Street, Bankal, Lapu-Lapu, 6015 Cebu",
    latitude: 10.309573503362559,
    longitude: 123.99548191086609,
    status: "active"
  },
  {
    name: "PickleBear Pickleball Court",
    address: "Mactan Airport Rd., Lapu-Lapu, 6015 Cebu",
    latitude: 10.310727203913649,
    longitude: 123.99985446389832,
    status: "active"
  },
  {
    name: "Jump Serve Pickleball Warehouse",
    address: "Casia Soong, Barangay Mactan, Lapu-Lapu, Cebu",
    latitude: 10.306301975702219,
    longitude: 123.99855074502695,
    status: "active"
  },
  {
    name: "Pickleball Diaries by Iskinita",
    address: "Bagumbayan Uno, Maribago, Lapu-Lapu, 6015 Cebu",
    latitude: 10.291486629065975,
    longitude: 123.99881148880121,
    status: "active"
  },
  {
    name: "Mactan Pickleball Club",
    address: "Cebu Plant Company, Casanta Soong, Lapu-Lapu, 6015 Cebu",
    latitude: 10.30605582523072,
    longitude: 124.0037745730924,
    status: "active"
  },
  {
    name: "Paddle Point Club",
    address: "G.Y. Dela Serna St., Lapu-Lapu, 6015 Cebu",
    latitude: 10.311799369918875,
    longitude: 123.94961947637917,
    status: "active"
  },
  {
    name: "Manson Pickleball",
    address: "359 Caltex Road, Lapu-Lapu, Cebu",
    latitude: 10.307264444164145,
    longitude: 123.9439038919599,
    status: "active"
  },
  {
    name: "The Picklers Camp LapuLapu",
    address: "Sitio Canjulao 1st, Lapu-Lapu, Cebu",
    latitude: 10.298012993240699,
    longitude: 123.9455632551784,
    status: "active"
  },
  {
    name: "Lapu-Lapu City Cebu Pickleball Club",
    address: "Provident Homes, Kinalumsan, Lapu-Lapu, Cebu",
    latitude: 10.298285098613768,
    longitude: 123.94501013410557,
    status: "active"
  },
  {
    name: "ABC Pickleball Courts",
    address: "7WVR+GJV, A & B Compound, 2nd Street, Canjulao, Lapu-Lapu, Cebu",
    latitude: 10.29547333177041,
    longitude: 123.9412304734412,
    status: "active"
  },
  {
    name: "PARADISE MACTAN PICKLEBALL COURT",
    address: "Babag 1, 311 Purok Bombshell, Lapu-Lapu, Cebu",
    latitude: 10.286584355622477,
    longitude: 123.94445701303273,
    status: "active"
  },
  {
    name: "Booms Pickleball and Sports Center",
    address: "Zone Sunlot, Lapu-Lapu, 6015 Cebu",
    latitude: 10.283772484518117,
    longitude: 123.93920236284082,
    status: "active"
  },
  {
    name: "Lob Side Pickleball Court",
    address: "Ibabao Barangay Rd., Cordova, Cebu",
    latitude: 10.270447007991967,
    longitude: 123.95340936760286,
    status: "active"
  },
  {
    name: "Ace and Dink Pickleball Yard",
    address: "8XC9+W5R, Lapu-Lapu, Cebu",
    latitude: 10.324166516616687,
    longitude: 123.96905934159179,
    status: "active"
  }
];

async function removeDuplicates() {
  const [duplicates] = await sequelize.query(`
    SELECT id FROM (
      SELECT id,
        row_number() OVER (
          PARTITION BY lower(trim(name)), lower(trim(address))
          ORDER BY created_at, id
        ) AS rn
      FROM pickleball_courts
    ) t
    WHERE rn > 1
  `);

  if (duplicates.length) {
    await PickleballCourt.destroy({ where: { id: duplicates.map((row) => row.id) } });
  }
  return duplicates.length;
}

async function seed() {
  try {
    await sequelize.sync();

    const removed = await removeDuplicates();
    if (removed) {
      console.log(`Removed ${removed} duplicate court(s).`);
    }

    let created = 0;
    for (const court of courts) {
      const [, wasCreated] = await PickleballCourt.findOrCreate({
        where: { name: court.name, address: court.address },
        defaults: court,
      });
      if (wasCreated) created++;
    }

    console.log(`Seeding complete! Created: ${created}, Skipped (already existed): ${courts.length - created}`);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

seed();
