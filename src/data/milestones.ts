// Motor & developmental milestone checklists (KPSP-style), 0-24 months.
// Source: Buku KIA 2024, "Penanda Perkembangan Anak" sheets (pp. 52-69), Kemenkes RI.
// Rule per the book: if the child cannot do ANY one item ("Tidak"), bring them to Puskesmas.
// Items are Indonesian-first (parents hear these words at Posyandu) with English subtitles.
// Each item carries a targeted stimulation tip (per-item, activity-first) and a KPSP domain tag.
// Tip sources: the book's own "Stimulasi bayi..." lists (mapped per milestone) plus WHO's
// Nurturing Care Practice Guide (https://www.who.int/publications/i/item/9789241514064).

export type MilestoneDomain = 'gross-motor' | 'fine-motor' | 'speech' | 'social' | 'independence'

export const domainLabels: Record<MilestoneDomain, string> = {
  'gross-motor': 'Motor kasar',
  'fine-motor': 'Motor halus',
  speech: 'Bicara & bahasa',
  social: 'Sosialisasi',
  independence: 'Kemandirian',
}

export interface MilestoneItem {
  id: string
  en: string
  domain: MilestoneDomain
  tip: { id: string; en: string }
}

export interface MilestoneBand {
  rangeLabel: string
  maxAge: number
  items: MilestoneItem[]
  tips: string[]
}

export const milestoneBands: MilestoneBand[] = [
  {
    rangeLabel: '1–3 months',
    maxAge: 3,
    items: [
      { id: 'Bayi bisa mengangkat kepala mandiri hingga setinggi 45 derajat?', en: 'Lifts their head 45° on their own', domain: 'gross-motor',
        tip: { id: 'Tengkurapkan bayi 2–3 kali sehari sebentar saja; rayu dengan wajah atau mainan berwarna tepat di depannya.', en: 'Short tummy-time sessions 2–3× a day; coax with your face or a bright toy just in front.' } },
      { id: 'Bayi bisa menggerakkan kepala dari kiri/kanan ke tengah?', en: 'Moves head from left/right to the center', domain: 'gross-motor',
        tip: { id: 'Gantung mainan berwarna-warni bergantian di sisi kiri dan kanan supaya ia menoleh ke tengah.', en: 'Alternate a colorful toy between the left and right sides to draw the head toward the middle.' } },
      { id: 'Bayi bisa melihat dan menatap wajah Anda?', en: 'Looks at and gazes at your face', domain: 'social',
        tip: { id: 'Dekatkan wajah Anda ±30 cm, senyum lebar, dan ajak bicara pelan-pelan.', en: 'Hold your face about 30 cm away, smile broadly and talk gently.' } },
      { id: 'Bayi bisa mengoceh spontan atau bereaksi dengan mengoceh?', en: 'Cooes spontaneously or responds by cooing', domain: 'speech',
        tip: { id: 'Tirukan ocehannya, lalu beri jeda — biarkan ia "menjawab" dulu.', en: 'Imitate baby’s cooing, then pause — let them "answer" first.' } },
      { id: 'Bayi suka tertawa keras?', en: 'Laughs out loud', domain: 'social',
        tip: { id: 'Bermain cilukba, gelitik perut dengan lembut, dan tunjukkan mimik wajah yang lucu.', en: 'Play peekaboo, gentle tummy tickles and funny facial expressions.' } },
      { id: 'Bayi bereaksi terkejut terhadap suara keras?', en: 'Startles at loud sounds', domain: 'speech',
        tip: { id: 'Buat bunyi genta atau suara lembut dari kiri-kanan; amati ia menoleh ke arah suara.', en: 'Make soft rattle or voice sounds from each side; watch baby turn toward them.' } },
      { id: 'Bayi membalas tersenyum ketika diajak bicara/tersenyum?', en: 'Smiles back when talked to or smiled at', domain: 'social',
        tip: { id: 'Seringlah berhadapan muka dan senyum lebar ke bayi; tunggu balasan senyumnya.', en: 'Lots of face-to-face time with big smiles; wait for the return smile.' } },
      { id: 'Bayi mengenal ibu dengan penglihatan, penciuman, pendengaran, kontak?', en: 'Recognizes mother by sight, smell, hearing, touch', domain: 'social',
        tip: { id: 'Dekap dan gendong dengan kontak kulit ke kulit; panggil namanya dengan suara lembut.', en: 'Cuddle with skin-to-skin contact; call their name softly.' } },
    ],
    tips: [
      'Peluk, cium, dan ayun bayi; senyum, tatap mata, ajak bicara',
      'Tirukan ocehan dan mimik bayi',
      'Kenalkan berbagai suara, bunyi, dan nyanyian',
      'Gantung benda berwarna yang berbunyi',
      'Bantu meraih, meraba, dan mengangkat kepala',
      'Gulingkan kanan-kiri, tengkurap-telentang',
    ],
  },
  {
    rangeLabel: '3–6 months',
    maxAge: 6,
    items: [
      { id: 'Bayi bisa berbalik dari telungkup ke telentang?', en: 'Rolls from tummy to back', domain: 'gross-motor',
        tip: { id: 'Baringkan di alas datar, taruh mainan di samping agak jauh sehingga ia perlu berguling untuk meraihnya.', en: 'On a flat mat, place a toy just out of reach to the side so rolling is needed to get it.' } },
      { id: 'Bayi bisa mengangkat kepala secara mandiri hingga tegak 90°?', en: 'Holds head steady at 90° on their own', domain: 'gross-motor',
        tip: { id: 'Perpanjang tengkurap sedikit demi sedikit; angkat mainan tinggi-tinggi supaya ia menengadah lebih lama.', en: 'Lengthen tummy time gradually; raise a toy high to encourage longer looking up.' } },
      { id: 'Bayi bisa mempertahankan posisi kepala tetap tegak dan stabil?', en: 'Keeps head upright and stable', domain: 'gross-motor',
        tip: { id: 'Gendong tegak dengan menopang leher, dan longgarkan topangan seiring ia semakin kuat.', en: 'Carry upright supporting the neck, easing support as strength grows.' } },
      { id: 'Bayi bisa menggenggam mainan kecil atau mainan bertangkai?', en: 'Grasps small or handled toys', domain: 'fine-motor',
        tip: { id: 'Berikan mainan sebesar kepalan yang mudah digenggam: cincin, kain berbunyi, atau bertangkai.', en: 'Offer fist-sized easy-grip toys: rings, rattling cloth, or handled toys.' } },
      { id: 'Bayi bisa meraih benda yang ada dalam jangkauannya?', en: 'Reaches for objects within reach', domain: 'fine-motor',
        tip: { id: 'Gantung mainan tepat di atas dada supaya ia meraih dan menepuknya.', en: 'Hang toys right above chest level to bat and reach for.' } },
      { id: 'Bayi bisa mengamati tangannya sendiri?', en: 'Watches their own hands', domain: 'fine-motor',
        tip: { id: 'Gerakkan jari-jari di depan wajahnya, lalu biarkan mengamati tangannya sendiri.', en: 'Wiggle your fingers in front of baby, then let them watch their own hands.' } },
      { id: 'Bayi berusaha memperluas pandangan?', en: 'Tries to widen their view', domain: 'social',
        tip: { id: 'Ajak jalan-jalan mengelilingi rumah; tunjuk benda dan sebut namanya satu per satu.', en: 'Walk around the home together; point at and name objects one by one.' } },
      { id: 'Bayi mengarahkan matanya pada benda-benda kecil?', en: 'Fixes eyes on small objects', domain: 'fine-motor',
        tip: { id: 'Perlihatkan benda kecil berwarna cerah satu per satu, gerakkan perlahan di depan matanya.', en: 'Show one small bright object at a time, moved slowly in front of their eyes.' } },
      { id: 'Bayi mengeluarkan suara gembira bernada tinggi atau memekik?', en: 'Squeals with delight', domain: 'speech',
        tip: { id: 'Tirukan suaranya yang bernada; nyanyikan lagu dengan naik-turun nada.', en: 'Copy baby’s squeals; sing songs with rising and falling pitch.' } },
      { id: 'Bayi tersenyum ketika melihat mainan/gambar yang menarik saat bermain sendiri?', en: 'Smiles at interesting toys or pictures', domain: 'social',
        tip: { id: 'Tunjukkan gambar wajah tersenyum atau boneka sambil bermain bersama.', en: 'Show smiley-face pictures or puppets while playing together.' } },
    ],
    tips: [
      'Peluk, cium, pandang mata, senyum, bicara',
      'Mencari sumber suara bersama',
      'Bermain cilukba, melihat wajah di cermin',
      'Mengamati benda kecil dan benda bergerak',
      'Berguling-guling dan duduk bersama',
    ],
  },
  {
    rangeLabel: '6–9 months',
    maxAge: 9,
    items: [
      { id: 'Bayi bisa duduk secara mandiri?', en: 'Sits independently', domain: 'gross-motor',
        tip: { id: 'Dudukkan berdua di lantai dengan bantal bersandar di belakang; kurangi sandaran lama-kelamaan.', en: 'Sit together on the floor with a cushion behind; reduce the support over time.' } },
      { id: 'Bayi belajar berdiri, kedua kakinya menyangga sebagian berat badan?', en: 'Stands with legs bearing some weight', domain: 'gross-motor',
        tip: { id: 'Pegang kedua telapak tangannya dan tarik perlahan ke posisi berdiri; beri tepuk tangan.', en: 'Hold both palms and gently pull up to standing; applaud the effort.' } },
      { id: 'Bayi bisa merangkak meraih mainan atau mendekati seseorang?', en: 'Crawls toward a toy or a person', domain: 'gross-motor',
        tip: { id: 'Taruh mainan favorit ±1 meter di depannya dan rayu untuk mendekat.', en: 'Place a favorite toy about a meter ahead and coax baby toward it.' } },
      { id: 'Bayi bisa memindahkan benda dari satu tangan ke tangan lainnya?', en: 'Transfers objects between hands', domain: 'fine-motor',
        tip: { id: 'Berikan benda di satu tangan, lalu tawarkan benda kedua yang lebih menarik supaya harus memindahkan.', en: 'Give an object in one hand, then offer a more interesting second one so they must transfer.' } },
      { id: 'Bayi bisa memungut 2 benda, kedua tangan memegang 2 benda pada saat bersamaan?', en: 'Holds 2 objects, one in each hand', domain: 'fine-motor',
        tip: { id: 'Berikan dua mainan kecil sekaligus — satu untuk setiap tangan.', en: 'Offer two small toys at once — one for each hand.' } },
      { id: 'Bayi bisa memungut benda sebesar kacang dengan cara meraup?', en: 'Rakes up a bean-sized object', domain: 'fine-motor',
        tip: { id: 'Sebarkan benda sebesar kacang (cukup besar agar tidak tertelan) di atas meja dan biarkan meraupnya.', en: 'Scatter bean-sized items (too big to swallow) on a table and let baby rake them.' } },
      { id: 'Bayi bersuara tanpa arti: mamama, bababa, dadada, tatatata?', en: 'Babbles: mamama, bababa, dadada', domain: 'speech',
        tip: { id: 'Ucapkan "ma-ma", "ba-ba" dengan jelas berulang saat bermain; tunggu ia meniru.', en: 'Repeat clear "ma-ma", "ba-ba" during play; wait for baby to copy.' } },
      { id: 'Bayi mencari mainan/benda yang dijatuhkan?', en: 'Looks for a dropped toy', domain: 'fine-motor',
        tip: { id: 'Jatuhkan mainan di depannya, sembunyikan sebagian di bawah kain, lalu suruh mencari.', en: 'Drop a toy, hide it partly under a cloth, then encourage searching.' } },
      { id: 'Bayi bermain tepuk tangan / cilukba?', en: 'Plays pat-a-cake / peekaboo', domain: 'social',
        tip: { id: 'Ajak tepuk tangan tiap selesai satu aktivitas; main cilukba setiap hari.', en: 'Clap hands after each activity; play peekaboo every day.' } },
      { id: 'Bayi bergembira dengan melempar benda?', en: 'Delighted by throwing things', domain: 'gross-motor',
        tip: { id: 'Beri wadah dan benda ringan; tunjukkan cara melempar lalu rayakan bersama.', en: 'Give a container and light objects; model throwing, then cheer together.' } },
    ],
    tips: [
      'Peluk, senyum, bicara, panggil namanya',
      'Bersalaman, tepuk tangan, melambai ke orang lain',
      'Kenalkan nama orang (papa/mama) dan benda sekitar',
      'Tunjuk dan sebutkan nama gambar; bacakan dongeng',
      'Sembunyikan dan cari mainan bersama',
      'Duduk, merangkak, berdiri berpegangan',
    ],
  },
  {
    rangeLabel: '9–12 months',
    maxAge: 12,
    items: [
      { id: 'Bayi bisa mengangkat badannya ke posisi berdiri?', en: 'Pulls up to stand', domain: 'gross-motor',
        tip: { id: 'Letakkan mainan di atas sofa rendah; bantu dengan mendorong bokongnya naik.', en: 'Put a toy on a low sofa; help by boosting the bottom up.' } },
      { id: 'Bayi belajar berdiri selama 30 detik atau berpegangan di kursi?', en: 'Stands 30s or while holding onto furniture', domain: 'gross-motor',
        tip: { id: 'Latih berdiri memegang kursi yang stabil; nyanyikan lagu pendek selagi ia berdiri.', en: 'Practice standing holding a stable chair; sing a short song while up.' } },
      { id: 'Bayi dapat berjalan dengan dituntun?', en: 'Walks with support', domain: 'gross-motor',
        tip: { id: 'Pegang kedua tangannya dan ajak melangkah pelan mengikuti sofa.', en: 'Hold both hands and take slow steps along the sofa.' } },
      { id: 'Bayi mengulurkan lengan/badan untuk meraih mainan yang diinginkan?', en: 'Leans or reaches for a desired toy', domain: 'fine-motor',
        tip: { id: 'Letakkan mainan sedikit di luar jangkauan supaya ia harus mengulurkan lengan atau badan.', en: 'Place toys just out of reach so leaning or full reaching is needed.' } },
      { id: 'Bayi bisa menggenggam erat pensil?', en: 'Grips a pencil firmly', domain: 'fine-motor',
        tip: { id: 'Berikan crayon tebal atau pensil besar untuk digenggam; coba tekan ke kertas.', en: 'Offer a thick crayon or big pencil to grip; try pressing it on paper.' } },
      { id: 'Bayi memasukkan benda ke mulut?', en: 'Puts objects in mouth', domain: 'independence',
        tip: { id: 'Sediakan benda bersih dan aman untuk dikunyah; sebut namanya saat ia menjelajah.', en: 'Provide clean, safe mouthing objects; name them as baby explores.' } },
      { id: 'Bayi mengulang menirukan bunyi yang didengar?', en: 'Imitates sounds they hear', domain: 'speech',
        tip: { id: 'Tiru suara binatang dan benda di rumah ("kucing: meong") dan ajak ia meniru.', en: 'Imitate animal and household sounds ("cat: meow") and invite copying.' } },
      { id: 'Bayi menyebut 2-3 suku kata yang sama tanpa arti?', en: 'Says 2-3 repeated syllables', domain: 'speech',
        tip: { id: 'Perbanyak "percakapan" dua arah: ucapkan satu suku kata, tunggu, lalu ulangi.', en: 'Have two-way "conversations": say a syllable, wait, then repeat.' } },
      { id: 'Bayi mengeksplorasi sekitar, ingin tahu, ingin menyentuh apa saja?', en: 'Explores and is curious about everything', domain: 'independence',
        tip: { id: 'Siapkan satu "laci aman" berisi benda berbeda tekstur untuk disentuhnya.', en: 'Make one "safe drawer" with different-texture items to touch.' } },
      { id: 'Bayi bereaksi terhadap suara yang perlahan atau bisikan?', en: 'Reacts to soft sounds or whispers', domain: 'speech',
        tip: { id: 'Bisikkan namanya dari belakang saat ia tidak melihat; perhatikan ia menoleh.', en: 'Whisper their name from behind when they’re not looking; watch them turn.' } },
      { id: 'Bayi senang diajak bermain cilukba?', en: 'Enjoys playing peekaboo', domain: 'social',
        tip: { id: 'Variasikan cilukba: sembunyikan wajah dengan kain, muncul dari samping.', en: 'Vary peekaboo: hide behind a cloth, pop out from the side.' } },
      { id: 'Bayi mengenal anggota keluarga, takut pada orang yang belum dikenal?', en: 'Recognizes family, wary of strangers', domain: 'social',
        tip: { id: 'Perkenalkan anggota keluarga satu per satu dengan tenang; jangan memaksakan saat ia menangis.', en: 'Introduce family members calmly one by one; don’t force it when upset.' } },
    ],
    tips: [
      'Berbicara dengan boneka',
      'Menunjuk dan mengucapkan nama orang, benda, dan anggota tubuh',
      'Bacakan dongeng sambil menyuruh menunjuk',
      'Menyusun balok; sembunyikan dan cari mainan',
      'Memegang pensil dan mencoret-coret kertas',
      'Berjalan mundur, berjinjit',
    ],
  },
  {
    rangeLabel: '12–18 months',
    maxAge: 18,
    items: [
      { id: 'Anak bisa berdiri sendiri tanpa berpegangan?', en: 'Stands alone without holding on', domain: 'gross-motor',
        tip: { id: 'Dari posisi duduk, tahan tangannya sebentar lalu lepas sambil berhitung 1-2-3.', en: 'From sitting, hold hands briefly then let go while counting 1-2-3.' } },
      { id: 'Anak bisa membungkuk memungut mainan kemudian berdiri kembali?', en: 'Bends to pick up a toy and stands back up', domain: 'gross-motor',
        tip: { id: 'Sebar mainan kecil di lantai; rayu ia memungut satu per satu dari posisi berdiri.', en: 'Scatter small toys on the floor; have them collect one by one from standing.' } },
      { id: 'Anak bisa berjalan mundur lima langkah?', en: 'Walks backwards 5 steps', domain: 'gross-motor',
        tip: { id: 'Berhadap-hadapan, pegang kedua tangannya, ajak mundur perlahan sambil bernyanyi.', en: 'Face each other, hold both hands, and step backwards slowly while singing.' } },
      { id: 'Anak bisa memanggil ayah dengan kata "papa", memanggil ibu dengan kata "mama"?', en: 'Calls father "papa" and mother "mama"', domain: 'speech',
        tip: { id: 'Ucapkan "papa" saat ayah datang dan "mama" saat ibu datang — berulang dan jelas.', en: 'Say "papa" when dad arrives and "mama" when mom does — repeated and clear.' } },
      { id: 'Anak bisa menumpuk dua kubus?', en: 'Stacks 2 blocks', domain: 'fine-motor',
        tip: { id: 'Perlihatkan cara menumpuk dua balok, lalu biarkan mencoba; rayakan setiap tumpukan.', en: 'Model stacking two blocks, then let them try; cheer every stack.' } },
      { id: 'Anak bisa memasukkan kubus ke dalam kotak?', en: 'Puts blocks into a box', domain: 'fine-motor',
        tip: { id: 'Berikan wadah dan beberapa kubus; tunjukkan memasukkan satu per satu sambil berhitung.', en: 'Give a container and blocks; show dropping them in one by one while counting.' } },
      { id: 'Anak bisa menunjuk apa yang diinginkan tanpa menangis/merengek?', en: 'Points at wants without crying', domain: 'independence',
        tip: { id: 'Tawarkan dua pilihan dan tunggu ia menunjuk; penuhi keinginannya segera.', en: 'Offer two choices and wait for pointing; honor the choice right away.' } },
      { id: 'Anak bisa memperlihatkan rasa cemburu/bersaing?', en: 'Shows jealousy or competitiveness', domain: 'social',
        tip: { id: 'Ajak bermain berdua dengan satu mainan secara bergiliran.', en: 'Play together with one toy, taking turns.' } },
    ],
    tips: [
      'Berjalan mundur dan naik tangga',
      'Tangkap dan lempar bola',
      'Menyusun balok atau puzzle, menggambar',
      'Bercerita tentang gambar di buku',
      'Main telpon-telponan, menyatakan keinginan',
      'Bermain dengan teman sebaya, petak umpet',
      'Merapikan mainan, membuka baju, makan bersama',
    ],
  },
  {
    rangeLabel: '18–24 months',
    maxAge: 24,
    items: [
      { id: 'Anak bisa berdiri sendiri tanpa berpegangan 30 detik?', en: 'Stands alone for 30 seconds', domain: 'gross-motor',
        tip: { id: 'Latih berdiri sambil bermain; hitung bersama sampai 10, lama-lama tambah.', en: 'Practice standing during play; count to 10 together, then stretch it longer.' } },
      { id: 'Anak bisa berjalan tanpa terhuyung-huyung?', en: 'Walks steadily without stumbling', domain: 'gross-motor',
        tip: { id: 'Ajak berjalan beriringan sambil memegang satu tangan — dulu lurus, lalu belok.', en: 'Walk side by side holding one hand — straight paths first, then turns.' } },
      { id: 'Anak bisa menumpuk 4 buah kubus?', en: 'Stacks 4 blocks', domain: 'fine-motor',
        tip: { id: 'Bangun menara empat balok bersama-sama; biarkan ia meniru satu per satu.', en: 'Build a 4-block tower together; let them copy it block by block.' } },
      { id: 'Anak bisa memungut benda kecil dengan ibu jari dan jari telunjuk?', en: 'Picks small objects with thumb and index finger', domain: 'fine-motor',
        tip: { id: 'Sebar benda kecil di atas nampan; ajak memungut satu-satu masuk ke wadah.', en: 'Scatter small items on a tray; pick them one by one into a container.' } },
      { id: 'Anak bisa menggelindingkan bola ke arah sasaran?', en: 'Rolls a ball toward a target', domain: 'gross-motor',
        tip: { id: 'Duduk berhadapan dan gelindingkan bola besar perlahan ke arahnya.', en: 'Sit facing each other and roll a large ball slowly toward them.' } },
      { id: 'Anak bisa menyebut 3–6 kata yang mempunyai arti?', en: 'Says 3–6 meaningful words', domain: 'speech',
        tip: { id: 'Sebutkan nama benda saat dipakai ("makan", "minum", "bola"); ulangi dan rayakan.', en: 'Name objects in use ("eat", "drink", "ball"); repeat and celebrate.' } },
      { id: 'Anak bisa membantu/menirukan pekerjaan rumah tangga?', en: 'Helps or imitates household chores', domain: 'independence',
        tip: { id: 'Berikan kain kecil saat Anda membersihkan; ajak ikut "menyapu" mainannya.', en: 'Hand over a small cloth while you clean; invite toy "sweeping".' } },
      { id: 'Anak bisa memegang cangkir sendiri, belajar makan-minum sendiri?', en: 'Holds a cup alone, learning to self-feed', domain: 'independence',
        tip: { id: 'Sediakan cangkir kecil setengah terisi dan sendok pendek; biarkan berantakan.', en: 'Offer a half-filled small cup and short spoon; embrace the mess.' } },
    ],
    tips: [
      'Bicara, bertanya, bercerita, bernyanyi',
      'Tanya jawab, main telpon-telponan',
      'Perintah sederhana, membantu pekerjaan rumah',
      'Melepas baju, merapikan mainan',
      'Makan bersama dengan sendok garpu',
      'Menyusun balok, puzzle, menggambar',
      'Berlari, melompat, naik turun tangga',
      'Melempar, menangkap, menendang bola',
    ],
  },
]
