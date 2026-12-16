// Shared inline artwork for the small discovery buttons and their enlarged views.
const ink = '#212444', white = '#fffdf4', cream = '#fff1cf', gold = '#ffd14c', orange = '#ff9445';
const red = '#ff5068', rose = '#ff92b5', plum = '#d9306e', lilac = '#c59aff', violet = '#8155cf';
const blue = '#67d8ff', cobalt = '#527bed', mint = '#52e4bc', teal = '#159f9c', leaf = '#94de4e';
const piece = (color, d) => `<path fill="${color}" d="${d}"/>`;
const shade = (color, d) => `<path fill="${color}" stroke="none" d="${d}"/>`;
const line = (d, color = ink, width = 3.4) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`;
const oval = (color, x, y, rx, ry = rx, stroke = ink) =>
  `<ellipse fill="${color}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" stroke="${stroke}"/>`;
const dot = (color, x, y, r) => oval(color, x, y, r, r, 'none');
const ring = (color, r, width) =>
  `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const turn = (angle, art) => `<g transform="rotate(${angle} 50 50)">${art}</g>`;
const glint = (x, y, color = gold) =>
  `<path fill="${color}" stroke-width="2.8" d="M${x} ${y - 9}q2 7 9 9-7 2-9 9-2-7-9-9 7-2 9-9Z"/>`;
const eye = (x,y) => dot(ink,x,y,4.1) + dot(white,x-1,y-1.3,1.4);
const art = {
  kitten: turn(-9,
    piece(ink,'M20 37L18 10L39 24Q49 21 61 24L82 10L80 38Q97 72 50 78Q4 73 20 37Z') +
    shade(rose,'M24 20L35 28L26 33ZM76 20L74 33L65 28Z') +
    oval(gold,35,46,10,12) + oval(gold,65,46,10,12) +
    oval(ink,36,47,3,6) + oval(ink,64,47,3,6) +
    dot(white,33,42,3) + dot(white,61,42,3) +
    shade(rose,'M45 55Q50 52 55 55L50 60Z') +
    line('M43 61Q46 65 50 60Q54 65 57 61',white,2) +
    line('M6 53L21 56M7 66L22 62M79 56L94 53M78 62L93 66',ink,3) +
    piece(white,'M50 65L55 73L65 75L58 82L59 92L50 87L41 92L42 82L35 75L45 73Z')),

  pencil: turn(38,
    piece(cream,'M36 65H64L50 93Z') +
    piece(ink,'M46 84H54L50 93Z') +
    piece(gold,'M36 24H64V67L57 63L50 67L43 63L36 67Z') +
    shade(orange,'M56 26H62V63L56 60Z') +
    piece(red,'M36 26V17Q36 7 45 7H55Q64 7 64 17V26Z') +
    piece(mint,'M34 23H66V33H34Z') +
    line('M44 42V57',white,4) + glint(18,41) + glint(82,57,blue)),

  mustache: turn(-8,
    piece(ink,'M50 44C30 22 20 74 10 48C6 74 38 77 50 60C62 77 94 74 90 48C80 74 70 22 50 44Z') +
    line('M23 63Q30 62 38 51M61 49L68 55',lilac,3) + glint(22,32) + glint(78,28,rose)),

  door:
    piece(mint,'M16 89V11H76V89Z') +
    piece(violet,'M27 88V23H66V88Z') +
    piece(gold,'M66 22L88 10V91L66 86Z') +
    oval(red,74,58,4,5) +
    glint(37,40,cream) + glint(54,64,gold) + line('M8 89H65'),

  hat: turn(-12,
    oval(lilac,50,64,43,14) +
    shade(violet,'M13 65Q42 75 89 62Q87 76 50 76Q22 76 13 65') +
    piece(lilac,'M25 58Q23 27 36 24Q47 19 62 23Q76 24 76 58Q50 70 25 58Z') +
    shade(violet,'M58 25Q73 24 74 53H63Q70 32 58 25') +
    piece(red,'M25 46Q50 54 76 45L76 58Q50 69 25 58Z') +
    line('M33 36Q34 29 42 29',white,4) +
    piece(gold,'M61 49C51 40 62 33 68 42C74 33 85 42 76 49C87 56 77 65 69 57C61 66 51 55 61 49Z') +
    dot(plum,69,50,4)),

  berry: turn(12,
    piece(red,'M16 44C14 19 78 13 84 42C89 61 63 90 52 91C36 92 16 64 16 44Z') +
    shade(plum,'M78 38Q77 61 53 79Q47 83 39 81Q48 93 57 87Q86 65 81 42Z') +
    piece(leaf,'M45 23Q31 13 19 21L34 29Q20 31 16 44Q35 43 42 36Q42 46 50 51Q58 45 59 34Q71 43 85 39Q78 28 67 27L79 17Q63 13 54 21L58 10L47 9Z') +
    line('M29 49L31 52M46 60L47 64M68 48L67 52M60 68L58 71M36 64L37 66',cream,4) +
    line('M26 39L32 36',white,3)),

  heart: turn(-9,
    piece(red,'M49 88C34 78 3 53 10 31C16 13 37 9 50 29C63 8 88 14 91 35C94 56 67 79 55 88Q52 91 49 88Z') +
    shade(plum,'M82 26Q98 45 62 78L52 87L40 77Q77 57 82 26') +
    line('M20 37Q21 27 31 26',white,6) + dot(rose,21,48,3) +
    glint(72,18,cream)),

  paw: turn(-12,
    oval(rose,20,40,10,13) + oval(rose,39,26,10,15) +
    oval(rose,62,25,10,15) + oval(rose,81,40,10,13) +
    piece(rose,'M49 44C32 43 10 74 24 84C33 91 43 82 50 82C61 82 70 92 79 81C89 68 64 42 49 44Z') +
    shade(red,'M25 75Q30 84 46 76Q52 73 64 78Q75 82 79 73Q79 89 61 82Q50 77 39 83Q24 88 25 75') +
    line('M34 64Q37 57 43 55M35 22L37 19M58 20L60 18',white,4)),

  star: turn(-8,
    piece(gold,'M44 14Q50 2 56 14L66 33L87 36Q99 37 90 48L74 63L77 84Q79 95 68 89L50 78L30 88Q19 94 22 82L26 62L10 46Q2 38 15 35L36 33Z') +
    shade(orange,'M88 40L71 61L75 86L50 75L25 86L27 76Q66 65 88 40') +
    line('M41 38L48 23M22 42L29 41',white,4.5) +
    eye(39,51) + eye(61,51) + line('M46 59Q50 65 55 59') +
    dot(rose,32,57,3.5) + dot(rose,68,57,3.5)),

  feather:
    piece(mint,'M20 75Q12 57 29 36L33 44L35 29Q58 7 90 9Q92 28 81 47L67 49L76 54Q68 67 51 72L44 68L45 75Q31 81 20 75Z') +
    shade(teal,'M23 74Q65 42 86 14Q88 31 79 45L61 48L73 55Q64 65 52 69L40 65L42 74Q32 78 23 74') +
    line('M10 91Q36 57 75 24',ink,5) +
    line('M36 62L51 58M49 48L50 36M60 38L73 35') +
    line('M41 33Q52 23 65 19',white,4),

  moon:
    piece(gold,'M60 12C38 38 58 77 88 66C76 92 36 99 17 68C-1 37 27 4 60 12Z') +
    shade(orange,'M16 57Q36 91 81 71C62 95 23 88 16 57') +
    line('M21 40Q25 28 36 24',white,5) +
    line('M28 50Q33 55 39 49M40 61Q44 65 48 61') +
    dot(rose,27,59,4) + glint(77,25) + glint(66,46,rose),

  fish: turn(-6,
    piece(orange,'M37 34Q44 14 64 17L61 35ZM46 67Q51 83 69 79L61 63Z') +
    piece(red,'M72 48Q81 32 94 31Q89 48 94 66Q79 64 72 54Z') +
    piece(gold,'M8 51C24 24 58 20 80 50C61 82 26 78 8 51Z') +
    shade(orange,'M15 56Q37 68 74 50Q59 75 37 70Q24 68 15 56') +
    piece(cream,'M41 30Q52 51 41 72Q49 73 56 69Q65 50 55 32Q48 29 41 30Z') +
    piece(red,'M45 52Q58 47 60 59Q46 63 45 52Z') +
    eye(28,47) + line('M14 56Q21 59 24 55M29 37L34 35',ink,2.8) +
    dot(blue,10,29,4) + dot(mint,18,18,3)),

  owl:
    line('M32 83L30 90M39 83L40 90M61 83L61 90M68 83L71 90',ink,5) +
    piece(lilac,'M17 43L14 14Q27 15 34 23Q49 17 65 23L85 13L82 43C97 94 4 107 17 43Z') +
    shade(violet,'M19 46Q12 75 39 82Q27 63 33 48ZM80 46Q88 71 64 80Q73 59 66 48Z') +
    oval(cream,50,66,19,17,'none') +
    oval(white,34,43,17) + oval(white,66,43,17) +
    dot(ink,37,43,9) + dot(ink,63,43,9) + dot(white,34,40,3) + dot(white,60,40,3) +
    piece(gold,'M42 54L50 49L58 54L50 63Z') +
    line('M40 69L44 72L47 69M54 69L58 72L61 69',violet,3),

  lantern: turn(8,
    oval(gold,50,21,12) + oval(cream,50,21,5,5,'none') +
    piece(blue,'M26 36L74 36L69 79H30Z') +
    shade('#2378a7','M29 38H72L70 49L29 43Z') +
    piece(gold,'M52 46Q66 58 60 70Q53 79 42 72C30 61 47 55 52 46Z') +
    shade(orange,'M51 59Q62 72 49 72Q42 71 51 59') +
    piece(red,'M20 36L34 24H65L80 36Q82 41 71 41H28Q17 41 20 36ZM27 75H72L79 87Q50 92 21 87Z') +
    line('M35 32L42 29M34 81H40M35 49L36 56',white,3.4) +
    line('M10 48L17 51M16 64L10 68M84 52L91 49M84 64L90 67',orange,4)),

  shell:
    piece(rose,'M36 79Q12 67 8 49Q4 36 17 33Q16 19 30 21Q36 10 49 16Q62 9 70 21Q84 17 84 34Q95 37 91 50Q86 66 64 79L67 86H33Z') +
    shade(red,'M10 44Q25 61 49 65Q71 63 90 46Q79 71 61 78H38Q14 64 10 44') +
    line('M17 33L40 70M30 21L44 65M49 16V59M70 21L56 65M84 34L60 70',plum,3.3) +
    oval(cream,50,67,14) + shade('#f6b780','M39 70Q51 77 61 64Q61 77 50 79Q41 79 39 70') +
    dot(white,46,62,4) + glint(78,18,white),

  spoon: turn(37,
    piece('#b8e2ff','M44 47C18 38 34 6 50 6S81 40 56 47L59 85Q59 94 50 94Q40 94 41 85Z') +
    shade('#6396df','M37 24Q52 32 63 20Q71 43 50 43Q35 41 37 24') +
    line('M52 52L55 83Q55 89 49 89',cobalt,4) +
    line('M40 24Q42 15 49 14M47 57L46 77',white,4) +
    glint(22,57,gold)),

  lemon: turn(-16,
    piece(leaf,'M61 34Q62 10 88 13Q86 34 61 34Z') +
    piece(gold,'M11 63Q16 34 38 27Q59 21 69 29Q77 24 82 31Q85 37 81 42Q91 61 72 75Q54 91 29 79Q15 87 11 75Q8 67 11 63Z') +
    shade(orange,'M18 70Q60 86 80 44Q88 67 62 78Q44 84 30 76Q17 82 18 70') +
    line('M24 50Q31 37 48 35',white,6) +
    dot(white,20,60,3) + dot('#b46a1f',57,65,2) + dot('#b46a1f',64,60,2) +
    line('M59 28Q52 16 41 16',ink,4)),

  note: turn(-7,
    piece(lilac,'M31 25L82 15V64Q78 80 60 78Q45 76 53 63Q59 54 73 56V35L40 42V74Q36 90 16 86Q4 83 11 71Q19 62 31 65Z') +
    shade(violet,'M12 78Q24 85 38 71Q36 86 20 85Q12 85 12 78M54 69Q70 76 80 64Q75 78 62 76Q54 75 54 69') +
    line('M42 29L71 24M20 72L25 70M61 63L65 62',white,4) +
    glint(16,22) + glint(79,86,rose)),

  ribbon: turn(-6,
    piece(plum,'M44 49Q40 78 19 84L31 85L33 94Q50 80 51 57Q55 85 75 90L73 80L87 81Q62 67 61 47Z') +
    piece(red,'M47 39C14 5 3 22 12 52Q12 71 45 55ZM54 39C86 7 96 21 89 52Q87 68 57 55Z') +
    shade(plum,'M16 51Q16 37 45 46V51Q17 65 16 51M85 52Q82 37 55 46V51Q84 65 85 52') +
    line('M17 35Q17 23 28 29M73 28Q81 23 84 29',rose,5) +
    oval(gold,50,47,12,13) + dot(cream,47,43,4)),

  ticket: turn(-16,
    piece(gold,'M10 25H90V41Q75 50 90 59V75H10V59Q25 50 10 41Z') +
    shade(orange,'M12 62Q48 74 88 61V73H12Z') +
    line('M67 25V30M67 40V46M67 56V61M67 70V75M77 32V37M77 64V68') +
    piece(red,'M42 33L47 44L59 46L50 54L53 65L42 60L32 65L33 54L25 45L37 44Z') +
    line('M17 32H30',white,4)),

  map: turn(6,
    piece(cream,'M10 23L35 13L63 23L88 13L92 76L62 87L37 77L8 87Z') +
    shade(mint,'M12 25L33 17L34 42L23 47L21 64L11 57ZM65 34L73 40L85 36L89 74L64 84L68 63L79 55L73 50L64 54Z') +
    shade('#ffce88','M36 16L61 24L60 84L38 75Z') +
    line('M35 15L37 76M63 24L62 86',ink,2.6) +
    line('M19 69L25 63M31 58L38 54M46 49Q49 46 52 51M54 59L60 62M65 56L69 50',cobalt,4) +
    line('M59 29L77 44M76 26L60 45',ink,9) +
    line('M59 29L77 44M76 26L60 45',red,4.5) + dot(ink,18,70,4)),

  key: turn(42,
    piece(gold,'M42 49C15 41 24 6 50 6S84 42 57 49V58H70V69H57V76H67V87H56L50 94L42 87Z') +
    shade(orange,'M59 11Q82 36 47 45V85L50 90L54 86V47Q84 35 59 11') +
    oval(cream,50,26,10) +
    line('M34 25Q35 17 42 15M47 52V71',white,4)),

  cloud:
    piece(white,'M22 77C2 74 2 45 21 43C16 27 31 19 41 26C50 5 82 14 79 40C101 44 97 74 79 76Z') +
    shade('#96dcff','M11 59Q25 78 44 65Q58 76 67 63Q86 63 89 50Q98 78 67 74H25Q11 73 11 59') +
    line('M48 29Q56 20 66 27','#badfff',4) +
    eye(35,47) + eye(63,47) + line('M44 54Q49 62 54 54') +
    oval(rose,28,54,5,3,'none') + oval(rose,70,54,5,3,'none') +
    glint(17,21),

  ice: turn(9,
    piece('#ffb659','M26 46H75L55 89Q51 98 46 90Z') +
    line('M36 57L60 74M44 54L65 64M63 56L40 73M64 65L46 81','#b75d35',2.8) +
    piece(rose,'M18 39Q16 16 47 12Q76 9 82 39C99 53 79 64 69 53C75 73 55 75 56 57Q47 68 37 54C20 64 6 52 18 39Z') +
    shade('#f96b9c','M16 48Q22 53 37 46Q47 57 57 50Q61 49 60 59Q59 70 65 65L66 47Q80 54 84 44Q92 60 67 50L68 62Q60 77 57 55Q45 65 37 51Q25 61 16 48') +
    line('M29 28L36 23M31 40L35 44M51 32L55 25M68 31L72 37',cream,4.5) +
    line('M43 38L48 41M65 42L69 39M42 22L46 23',plum,3.5) +
    oval(red,59,14,9) + dot(white,56,11,2.4)),

  bell: turn(14,
    oval(red,50,78,12) +
    oval(gold,50,18,10) +
    piece(gold,'M24 50Q24 23 50 22Q77 21 76 50Q76 62 85 69Q91 78 76 78H22Q8 76 16 68Q24 59 24 50Z') +
    shade(orange,'M58 25Q85 35 68 67L82 72L82 75H23L52 67Q69 56 58 25') +
    line('M23 66Q52 62 78 66M50 13V16') +
    line('M34 46Q34 36 44 33M33 53V55',white,5) +
    line('M8 41L14 43M9 25L16 30M85 40L91 38M82 29L88 23',orange,4)),

  spark:
    piece(gold,'M44 7Q49 47 82 51Q51 57 45 93Q36 57 6 51Q37 45 44 7Z') +
    shade(orange,'M44 28Q50 49 70 51Q47 57 45 80L40 58L18 51Q46 52 44 28') +
    shade(white,'M43 35Q45 49 54 51Q45 54 44 63Q41 53 34 51Q42 49 43 35') +
    piece(rose,'M75 9Q76 22 91 24Q78 27 75 40Q73 28 60 24Q74 22 75 9Z') +
    glint(77,76,mint) + glint(20,78,lilac) + dot(orange,22,24,4),

  button: turn(16,
    oval(teal,50,53,39) + oval(mint,50,47,39) + oval('#aafbe4',50,47,29) +
    oval(ink,40,37,4) + oval(ink,60,37,4) + oval(ink,40,57,4) + oval(ink,60,57,4) +
    line('M40 37L60 57M40 57L60 37',ink,10) +
    line('M40 37L60 57M40 57L60 37',red,5.8) +
    line('M20 31Q24 24 31 20',white,4)),

  dog: turn(-7,
    piece(cream,'M17 53Q14 12 51 16Q85 11 83 55Q88 82 53 85Q14 86 17 53Z') +
    shade('#eda04c','M47 18Q65 13 73 25L71 43Q69 59 56 54Q48 49 49 38Q51 26 47 18') +
    piece('#bd653e','M33 19Q5 10 7 55C7 74 24 67 24 48Q26 31 33 19ZM67 18Q92 12 93 54C94 71 80 70 77 51Q74 28 67 18Z') +
    piece(red,'M42 72Q41 91 52 90Q62 89 60 73Z') +
    oval(white,50,66,21,12,'none') + eye(37,45) + eye(65,45) +
    line('M33 68Q42 79 51 67Q60 78 68 68M51 67V58') +
    piece(ink,'M43 57Q44 54 51 54Q58 54 59 57Q59 62 51 65Q43 61 43 57Z') +
    dot(white,48,57,2) + dot(rose,26,56,4) + dot(rose,74,56,4)),

  camera: turn(-9,
    piece(mint,'M9 38Q9 29 19 29L32 29L38 18H63L69 29H82Q91 29 91 38V73Q91 82 81 82H20Q9 82 9 73Z') +
    shade(teal,'M11 60Q30 76 89 67V73Q89 80 80 80H19Q11 80 11 73') +
    piece('#534879','M9 48H91V70H9Z') +
    oval(cream,50,55,23) + oval(cobalt,50,55,16) +
    shade(blue,'M37 54Q46 65 63 52Q63 71 45 67Q38 63 37 54') +
    dot(white,45,49,4) + dot(white,49,58,2) +
    line('M43 26H57',white,4) + dot(red,21,38,4) +
    glint(79,26,gold)),

  crab:
    line('M25 55L15 64L11 75M34 71L28 77L26 86M26 64L17 75L16 83M75 55L85 64L89 75M66 71L72 77L74 86M74 64L83 75L84 83M29 58L13 41M71 58L87 41',ink,5) +
    piece(red,'M17 19Q-2 34 14 46Q34 57 31 26L21 35ZM83 19Q102 34 86 46Q66 57 69 26L79 35Z') +
    oval(red,50,56,29,22) +
    shade(plum,'M24 59Q51 78 76 56Q72 76 51 76Q29 76 24 59') +
    oval(white,39,35,10) + oval(white,61,35,10) +
    eye(39,34) + eye(61,34) + line('M41 55Q50 68 59 55') +
    dot(rose,33,54,4) + dot(rose,67,54,4) +
    line('M12 31L11 35M88 31L89 35',white,3.5),

  light: turn(9,
    piece(gold,'M37 71C37 60 22 59 22 37Q22 12 50 11Q78 12 78 37C78 59 63 60 63 71Z') +
    shade(orange,'M61 16Q83 36 50 68H61C62 57 94 34 61 16') +
    line('M46 68L39 43L49 48L61 43L54 68') +
    piece(cobalt,'M36 68H64V80L56 89H44L36 81Z') +
    line('M39 79L61 75',white,3.6) +
    line('M32 34Q33 25 43 22',white,5) +
    line('M8 38H13M10 16L17 22M13 61L18 57M84 21L89 15M86 36H92M83 55L90 59',orange,5)),

  whale:
    piece(blue,'M8 58Q5 28 36 28C66 26 61 57 78 45Q66 38 68 26Q77 24 83 32Q85 22 94 23Q98 40 87 47C91 68 70 83 42 82Q13 82 8 58Z') +
    shade(cobalt,'M32 79Q67 65 85 46Q90 75 49 80Z') +
    piece(cream,'M9 60Q27 68 46 58Q51 80 39 82Q13 79 9 60Z') +
    line('M23 65L27 77M33 64L37 80','#ecae8f',2.6) +
    piece(blue,'M47 56Q53 51 56 57Q63 73 72 75Q59 86 49 68') +
    eye(30,49) + oval(rose,21,55,5,3,'none') +
    line('M22 37L29 34',white,4) +
    line('M38 21Q31 9 22 14M42 20Q46 8 56 11',teal,5) +
    dot(blue,15,20,3) + dot(blue,62,16,3),

  balloon:
    line('M35 62L41 80M65 62L59 80M50 65V79') +
    piece('#d5823c','M37 77H63L61 92H39Z') +
    line('M41 83H59',gold,3) +
    piece(red,'M38 67C26 58 17 47 17 33C17 14 32 6 50 6C68 6 83 16 83 33C83 46 71 59 62 67Z') +
    piece(gold,'M41 67C16 39 36 6 50 6C64 6 84 39 59 67Z') +
    piece(mint,'M47 67Q33 39 50 6Q67 39 53 67Z') +
    line('M24 30Q26 21 33 18',white,4) +
    line('M39 67H61',ink,6),

  radio: turn(-6,
    line('M30 31L69 12',ink,5) + oval(red,70,12,4) +
    piece(red,'M8 40Q7 30 17 30H82Q91 30 91 39V77Q91 86 82 86H17Q8 86 8 76Z') +
    shade(plum,'M11 65Q19 78 89 73V78Q89 84 79 84H17Q10 84 11 77') +
    oval(cream,35,58,20) +
    line('M24 49H46M22 58H48M24 67H46',ink,4.5) +
    piece(blue,'M62 41H83V51H62Z') +
    line('M76 41V51',white,3) + oval(gold,72,66,9) + line('M72 66L76 62') +
    line('M19 25H29',ink,5)),

  clock: turn(8,
    line('M28 78L21 89M73 78L79 89M50 24V11M44 10H56',ink,6) +
    piece(red,'M11 37C0 19 22 3 36 18ZM89 37C100 19 78 3 64 18Z') +
    oval(mint,50,53,35) + oval(cream,50,53,27) +
    line('M50 32V35M29 53H32M50 71V74M68 53H71') +
    line('M39 43L50 53L58 38',ink,5) +
    line('M51 54L61 64',red,3) +
    dot(red,50,53,4) + line('M15 24L19 20M78 18L83 21',white,3.5)),

  microphone: turn(32,
    piece(violet,'M33 45H67L58 86Q57 92 50 92Q41 92 41 86Z') +
    shade(lilac,'M37 51H44L48 87H44Z') +
    oval(lilac,50,30,23,24) +
    shade(violet,'M33 42Q64 45 69 21Q76 42 55 51Q40 55 33 42') +
    line('M41 19L60 38M52 17L65 30M35 26L49 40M58 19L39 38M47 17L34 30M65 26L50 41',ink,2.6) +
    piece(gold,'M33 47L67 47V55H33Z') +
    dot(rose,50,66,4.2) + glint(83,46,gold)),

  wave:
    piece(cobalt,'M7 78C31 73 21 23 56 16Q81 8 93 37Q81 31 73 43Q61 62 91 73Q84 88 67 81Q53 91 38 82Q16 88 7 78Z') +
    shade(blue,'M13 77C32 70 21 26 61 18L67 29Q43 36 55 62Q60 73 75 79Q66 78 58 74Q45 84 33 76Q22 81 13 77') +
    piece(white,'M24 46Q16 34 28 31Q23 17 38 18Q42 5 55 12Q70 3 77 17Q96 16 93 37Q85 29 80 38Q71 42 63 31C62 43 47 44 45 35Q40 50 24 46Z') +
    line('M28 69L37 54M51 59L56 66',white,4) +
    dot(mint,83,52,4) + dot(blue,90,60,2.6),

  wind:
    piece(blue,'M12 35Q29 35 55 33C76 32 64 12 56 24C50 33 38 24 47 16C64 0 85 16 76 35Q71 47 55 46H13Q3 41 12 35Z') +
    piece(mint,'M23 54L74 51Q86 50 85 43Q84 36 91 36Q100 38 92 53Q87 63 76 63L58 62Q69 75 60 85Q47 97 35 84Q33 74 42 75Q49 85 53 76Q53 65 36 65H23Q15 59 23 54Z') +
    line('M18 40L37 39M30 59L46 58',white,3) +
    line('M10 22H24M11 78H22M76 76H87',teal,4),

  whistle: turn(-12,
    oval(gold,17,52,10) +
    piece(orange,'M19 51Q22 29 43 30L87 30L90 49L69 54Q64 79 41 79Q17 76 19 51Z') +
    piece(gold,'M43 30L48 19H86L88 30Z') +
    piece(ink,'M54 27L56 23H65L66 27Z') +
    oval(red,43,54,17) +
    shade(plum,'M29 54Q43 68 57 49Q59 64 43 69Q31 68 29 54') +
    line('M33 49Q35 44 41 44M69 37H81',white,4) +
    line('M35 19L30 12M22 26L14 22',red,4)),

  anchor: turn(10,
    oval(blue,50,19,13) + oval(white,50,19,5.5) +
    piece(blue,'M44 32H56V69Q66 68 72 58L65 56L90 43L87 69L82 65Q76 78 56 84L50 92L44 84Q21 78 17 64L11 69L9 43L34 56L27 59Q34 69 44 69Z') +
    shade(cobalt,'M20 60Q52 92 80 60Q77 75 54 82L50 88L46 82Q26 76 20 60') +
    piece(gold,'M29 34H71V44H29Z') +
    line('M49 51V66M37 39H44',white,3.6)),

  flag: turn(-9,
    line('M22 17L23 88',ink,9) + line('M22 17L23 88',orange,3.5) +
    piece(red,'M24 22C45 2 67 36 91 17L85 38L91 56C69 75 47 39 24 61Z') +
    shade(plum,'M27 54C48 35 66 59 84 49L88 55C66 69 47 37 27 56Z') +
    oval(gold,22,15,7) +
    shade(cream,'M50 23L54 32L64 34L56 40L57 48L49 43L40 46L42 38L35 31L44 31Z')),

  wheel: turn(-10,
    Array.from({length:4},(_,i)=>turn(45*i,
      line('M50 10V90',ink,9) + line('M50 10V90',orange,3.5)
    )).join('') +
    ring(ink,31,15) + ring(gold,31,7) +
    oval(orange,50,50,13) + oval(mint,50,50,6) +
    line('M24 34Q31 23 41 20',white,3.5)),

  kite:
    line('M53 67C75 98 30 73 13 90') +
    piece(red,'M28 82L19 75V91L29 84L38 89V76Z') +
    piece(gold,'M13 33L62 7L89 44L51 73Z') +
    shade(red,'M60 11L56 38L19 32ZM56 39L84 44L53 68Z') +
    shade(mint,'M19 36L55 40L51 69Z') +
    line('M62 8L51 71M15 33L87 44') +
    line('M34 27L48 20',white,4) +
    glint(82,75,lilac),

  gift: turn(-7,
    piece(red,'M49 34C5 39 16 4 35 12Q46 15 49 34C53 2 83 6 79 24Q76 36 49 34Z') +
    line('M33 24L44 32M67 23L55 32',ink,3.3) +
    piece(mint,'M18 44H82V81Q82 89 75 89H24Q18 89 18 82Z') +
    shade(teal,'M21 47H80V58L20 55Z') +
    piece(red,'M42 46H58V89H42Z') +
    piece(mint,'M12 34H88V51H12Z') +
    piece(red,'M41 34H59V51H41Z') +
    line('M20 40H33M25 63V70',white,4) +
    glint(74,69,gold)),
};

export function propIcon(name) {
  const drawing = Object.hasOwn(art, name) ? art[name] : art.spark;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" stroke="${ink}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
}
