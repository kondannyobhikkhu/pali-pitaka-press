// The pages in Thai: a dictionary from each English text of the pages to its Thai, put in place as the page is made and whenever a script writes something.
// Loaded in the head, before the other scripts. English is the page as written; a text not in here stays English. The Thai word choices: words-th.json.
// Never touches the suttas, their names, or what a visitor writes. A link may name the language: words.html?lang=th
(() => {
  const KEY = 'lang', asked = new URLSearchParams(location.search).get('lang');
  const kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const keep = v => { try { localStorage.setItem(KEY, v); return true; } catch { return false; } };
  if (/^(th|en)$/.test(asked ?? '') && keep(asked)) history.replaceState(null, '', location.pathname + location.hash);
  const th = (/^(th|en)$/.test(asked ?? '') ? asked : kept()) === 'th';
  globalThis.TH = th;
  globalThis.T = s => s;
  if (th) document.documentElement.lang = 'th';
  addEventListener('pageshow', e => { if (e.persisted && (kept() === 'th') !== th) location.reload(); });

  const D = {
    // the bar
    'Pali Reader': 'อ่านพระสูตร', 'Book Maker': 'ทำหนังสือ', 'AI Writer': 'แปลด้วย AI', 'Development': 'การจัดทำ', 'Pages': 'หน้าต่าง ๆ', 'File for your AI': 'ไฟล์สำหรับ AI', 'Words': 'คำศัพท์', 'Pali Issues': 'ประเด็นบาลี', 'Repetitions': 'ข้อความที่ซ้ำ', 'The repository of this website': 'คลังไฟล์ของเว็บไซต์นี้', 'Technical Details': 'รายละเอียดทางเทคนิค',
    '☀\uFE0E Day': '☀\uFE0E กลางวัน', '☾\uFE0E Night': '☾\uFE0E กลางคืน', 'Day colours': 'สีสำหรับกลางวัน', 'Night colours': 'สีสำหรับกลางคืน',
    // Progress
    'Four Nikāyas': 'นิกายทั้งสี่', 'Dīgha': 'ทีฆนิกาย', 'Majjhima': 'มัชฌิมนิกาย', 'Saṁyutta': 'สังยุตตนิกาย', 'Aṅguttara': 'อังคุตตรนิกาย', 'Khuddaka': 'ขุททกนิกาย', 'Dhammapada': 'ธรรมบท', 'Udāna': 'อุทาน', 'Itivuttaka': 'อิติวุตตกะ', 'Suttanipāta': 'สุตตนิบาต', 'Khuddakapāṭha': 'ขุททกปาฐะ',
    'Vimānavatthu': 'วิมานวัตถุ', 'Petavatthu': 'เปตวัตถุ', 'Theragāthā': 'เถรคาถา', 'Therīgāthā': 'เถรีคาถา', 'Therāpadāna': 'เถราปทาน', 'Therīapadāna': 'เถรีอปทาน', 'Buddhavaṁsa': 'พุทธวงศ์', 'Cariyāpiṭaka': 'จริยาปิฎก', 'Jātaka': 'ชาดก',
    'Vinaya': 'พระวินัย', 'Bhikkhu Vibhaṅga': 'ภิกขุวิภังค์', 'Bhikkhunī Vibhaṅga': 'ภิกขุนีวิภังค์', 'Mahāvagga': 'มหาวรรค', 'Cūḷavagga': 'จุลวรรค', 'Parivāra': 'ปริวาร',
    'Progress': 'ความคืบหน้า', 'How much of the Pāli has an English translation of our own.': 'พระบาลีส่วนที่มีคำแปลภาษาอังกฤษของเราเองแล้ว', 'no English yet': 'ยังไม่มีคำแปล', 'part': 'มีบางส่วน', 'has English': 'มีคำแปลแล้ว', 'Book by book': 'แยกตามคัมภีร์', 'Checked and approved': 'ตรวจและรับรองแล้ว', 'What the reviewers have approved so far. A sutta whose left-out passages we restored counts once no question about it is open.': 'ส่วนที่ผู้ตรวจรับรองแล้วจนถึงขณะนี้ พระสูตรที่เราเติมข้อความที่ละไว้ให้เต็ม จะนับเมื่อไม่มีข้อสงสัยค้างอยู่แล้ว', 'Repeated phrases': 'ข้อความที่ซ้ำ', 'Restored suttas': 'พระสูตรที่เติมข้อความเต็มแล้ว',
    'The length of a bar is the length of the book.': 'ความยาวของแถบคือความยาวของคัมภีร์', 'From left to right it runs from the first sutta to the last.': 'เรียงจากซ้ายไปขวา ตั้งแต่พระสูตรแรกถึงพระสูตรสุดท้าย', 'That is less than the grey in the bar, because a line that returns is translated once.': 'น้อยกว่าส่วนสีเทาในแถบ เพราะบรรทัดที่ซ้ำกันแปลเพียงครั้งเดียว',
    '* Not in the Reader yet.': '* ยังไม่มีในหน้าอ่านพระสูตร', 'The few translated lines there are lines that also stand in the Nikāyas.': 'บรรทัดที่แปลแล้วในคัมภีร์เหล่านี้ คือบรรทัดที่มีในนิกายอื่นด้วย', 'Words are counted with the repeated passages (…pe…) written out, but in the books marked * they are not written out yet.': 'นับคำโดยเติมข้อความซ้ำ (…pe…) เต็มแล้ว ยกเว้นคัมภีร์ที่มีเครื่องหมาย * ซึ่งยังไม่ได้เติม',
    // the homepage
    'Read': 'อ่าน', 'the canonical Pāli texts, with English beside them where it is provided.': 'พระบาลีในพระไตรปิฎก มีคำแปลภาษาอังกฤษเคียงกันในส่วนที่แปลแล้ว', 'Select': 'เลือก', 'a whole vagga, a sutta, or only some lines.': 'ทั้งวรรค ทั้งพระสูตร หรือเพียงบางบรรทัด',
    'Send': 'ส่ง', 'Pāli and English': 'บาลีและอังกฤษ', 'Pāli selections': 'บาลีที่เลือก', 'Pāli and your English': 'บาลีและคำแปลของท่าน', 'Choose': 'เลือก', 'your own words for the Pāli selections in a word list.': 'คำแปลศัพท์บาลีของท่านเองในรายการคำศัพท์',
    'Save': 'บันทึก', 'one file of instructions (Markdown) and give it to your own AI to translate.': 'ไฟล์คำสั่งหนึ่งไฟล์ (Markdown) แล้วส่งให้ AI ของท่านแปล', 'Load': 'นำเข้า', 'its translation in the Book Maker.': 'คำแปลที่ได้ในหน้าทำหนังสือ',
    'Sort': 'เรียง', 'your texts': 'พระสูตร', 'Set': 'จัด', 'the look': 'รูปแบบ', 'Print': 'พิมพ์', 'your book': 'หนังสือ', 'How the texts were prepared, and what is still to be checked.': 'พระบาลีจัดเตรียมมาอย่างไร และยังมีสิ่งใดที่ต้องตรวจทาน',
    // the Words page
    'Word list': 'รายการคำศัพท์', 'Load a word list': 'นำเข้ารายการคำศัพท์', 'Load a list …': 'นำเข้ารายการ …', 'A file from your computer …': 'ไฟล์จากเครื่องของท่าน …', 'Save with my choices': 'บันทึกพร้อมคำที่เลือก', 'Save words only': 'บันทึกเฉพาะคำศัพท์',
    'Set all to Pāli': 'ใช้คำบาลีทั้งหมด', 'Bring back my choices': 'นำคำที่เลือกไว้กลับมา', 'Start over, no choices': 'เริ่มใหม่ทั้งหมด', 'The': '', 'puts your choices and the suttas you want translated into one file.': 'จะรวมคำที่ท่านเลือกกับพระสูตรที่ต้องการแปลไว้ในไฟล์เดียว',
    'Pāli or your English': 'คำบาลีหรือคำแปล', 'Find a word': 'ค้นหาคำ', 'Search': 'ค้นหา', 'Clear': 'ล้าง', 'Order of the list': 'การเรียงลำดับ', 'By category': 'ตามหมวด', 'Alphabetical': 'ตามอักษร', 'Add a Pāli word': 'เพิ่มคำบาลี (อักษรโรมัน)', 'Add': 'เพิ่ม',
    'Depends on context (say how in the note)': 'ขึ้นอยู่กับบริบท (โปรดอธิบายในหมายเหตุ)', 'Note': 'หมายเหตุ', 'Submit, next word': 'ตกลง ไปคำถัดไป', 'Skip': 'ข้าม', 'Back': 'ย้อนกลับ', 'Take off the list': 'เอาออกจากรายการ', 'also fine': 'ใช้ได้ด้วย', 'Your own word': 'คำแปลของท่านเอง',
    'How each translator renders it': 'ผู้แปลเป็นภาษาอังกฤษแต่ละท่านแปลว่าอย่างไร', 'Translator': 'ผู้แปล', 'Passages': 'จำนวนแห่ง', 'Renderings': 'คำแปล', 'few passages': 'ตัวอย่างน้อย', 'In the texts': 'ตัวอย่างในพระสูตร', 'No word found.': 'ไม่พบคำนี้', 'No words yet: add one below.': 'ยังไม่มีคำ เพิ่มได้ด้านล่าง',
    'this list': 'จากรายการนี้', 'your choice': 'คำที่ท่านเลือก', 'usual': 'ใช้กันทั่วไป',
    'Choose one first.': 'โปรดเลือกคำก่อน', 'Write your word first.': 'โปรดเขียนคำแปลของท่านก่อน', 'Every word is done. The AI Writer puts them to use.': 'ครบทุกคำแล้ว โปรดกด “บันทึกพร้อมคำที่เลือก” เพื่อเก็บเป็นไฟล์', 'This is the only word left.': 'เหลือคำนี้เพียงคำเดียว',
    'All the words, no choices made.': 'มีคำครบทุกคำ ยังไม่ได้เลือกคำแปล', 'Your choices are back.': 'นำคำที่ท่านเลือกไว้กลับมาแล้ว', 'Every word is set to its Pāli. The same button brings your choices back.': 'ใช้คำบาลีทุกคำแล้ว กดปุ่มเดิมเพื่อนำคำที่เลือกไว้กลับมา',
    'Your choices are not saved to a file. Replace them?': 'คำที่ท่านเลือกยังไม่ได้บันทึกเป็นไฟล์ ต้องการแทนที่หรือไม่', 'This browser cannot remember your choices. Save them to a file before you leave.': 'เบราว์เซอร์นี้จำคำที่ท่านเลือกไม่ได้ โปรดบันทึกเป็นไฟล์ก่อนออกจากหน้านี้',
    'That is not a word list: it must be a file saved here, or plain text with one Pāli word on each line.': 'ไฟล์นี้ไม่ใช่รายการคำศัพท์ ต้องเป็นไฟล์ที่บันทึกจากหน้านี้ หรือไฟล์ข้อความที่มีคำบาลีบรรทัดละหนึ่งคำ',
    'That list is in English. Press “English” above first, then load it.': 'รายการนี้เป็นภาษาอังกฤษ โปรดกด “English” ด้านบนก่อน แล้วจึงนำเข้า',
    'How each translator renders it: for each Pāli word, a random sample of up to 50 passages was taken from each translator, and the English that stands there for the word was counted. At most two passages come from one sutta, a repeated formula counts once, and the suttas that Ajahn Geoff has translated were taken first. A percentage is the share of those passages. Where fewer than 50 could be found, the number is smaller; under 15 it is marked “few passages”, for its percentages say little. A name without a percentage: that translator uses the word too, but not in the passages counted.':
      'คำแปลภาษาไทยที่ให้เลือกเป็นข้อเสนอที่ AI (Claude) เรียบเรียงขึ้น ยังไม่มีผู้รู้ตรวจทาน และไม่ได้นับจากคัมภีร์ฉบับแปล “ใช้กันทั่วไป” หมายถึงคำที่ AI เห็นว่ามักพบในฉบับแปลไทย หากไม่มีคำใดเหมาะ โปรดเขียนคำของท่านเอง ส่วนตารางผู้แปลเป็นภาษาอังกฤษนั้น สุ่มตัวอย่างไม่เกิน ๕๐ แห่งต่อผู้แปลหนึ่งท่าน แล้วนับว่าใช้คำใด ร้อยละคือสัดส่วนของตัวอย่างเหล่านั้น ถ้าน้อยกว่า ๑๕ แห่งจะระบุว่า “ตัวอย่างน้อย”',
    'The translators: Bhikkhu Bodhi (MN with Bhikkhu Ñāṇamoli; SN, AN, Snp); Bhikkhu Sujato (SuttaCentral); Ajahn Geoff, Ṭhānissaro Bhikkhu (dhammatalks.org); Maurice Walshe (DN); I.B. Horner (MN), F.L. Woodward (SN, AN), E.M. Hare (AN), Mrs. C.A.F. Rhys Davids (SN) and T.W. Rhys Davids (DN), Pali Text Society. Also the Digital Pāḷi Dictionary, DPD (dpdict.net).':
      'ผู้แปลเป็นภาษาอังกฤษ: Bhikkhu Bodhi (MN ร่วมกับ Bhikkhu Ñāṇamoli; SN, AN, Snp); Bhikkhu Sujato (SuttaCentral); Ajahn Geoff, Ṭhānissaro Bhikkhu (dhammatalks.org); Maurice Walshe (DN); I.B. Horner (MN), F.L. Woodward (SN, AN), E.M. Hare (AN), Mrs. C.A.F. Rhys Davids (SN) และ T.W. Rhys Davids (DN), Pali Text Society',
    'English of the example lines: Bhikkhu Bodhi (SN, AN, Snp), Bhikkhu Ñāṇamoli and Bhikkhu Bodhi (MN), Maurice Walshe (DN), © Wisdom Publications. In bold: the English for the word.': 'คำแปลอังกฤษของตัวอย่าง: Bhikkhu Bodhi (SN, AN, Snp), Bhikkhu Ñāṇamoli และ Bhikkhu Bodhi (MN), Maurice Walshe (DN), © Wisdom Publications ตัวหนาคือคำแปลของศัพท์นั้น',
    'Your list and choices stay in this browser and are sent nowhere. Save a file to keep them safe or to move them.': 'รายการและคำที่ท่านเลือกเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น ไม่ได้ส่งไปที่ใด โปรดบันทึกเป็นไฟล์เพื่อเก็บรักษาหรือส่งต่อ',
    'Four noble truths': 'อริยสัจ ๔', 'Noble eightfold path': 'อริยมรรคมีองค์ ๘', 'Five aggregates and the self': 'ขันธ์ ๕ และอัตตา', 'Dependent origination': 'ปฏิจจสมุปบาท', 'Sense bases': 'อายตนะ', 'Seven factors of awakening': 'โพชฌงค์ ๗', 'Four establishings of mindfulness': 'สติปัฏฐาน ๔',
    'Faculties and powers': 'อินทรีย์และพละ', 'Right efforts and bases of power': 'สัมมัปปธานและอิทธิบาท', 'Jhānas and concentration': 'ฌานและสมาธิ', 'Divine abidings': 'พรหมวิหาร', 'Hindrances': 'นิวรณ์', 'Fetters, taints and defilements': 'สังโยชน์ อาสวะ และกิเลส',
    'Three characteristics and insight': 'ไตรลักษณ์และวิปัสสนา', 'Liberation and Nibbāna': 'วิมุตติและนิพพาน', 'Kamma and ethics': 'กรรมและศีลธรรม', 'Attainers and people of the path': 'พระอริยบุคคลและบุคคลในทางปฏิบัติ', 'Training and the holy life': 'สิกขาและพรหมจรรย์', 'World and rebirth': 'โลกและการเกิดใหม่', 'Added': 'คำที่เพิ่ม',
    // the AI page
    'Make your own English of any suttas, with your own words and an AI of your choice. This page makes the file that you give to it.': 'แปลพระสูตรเป็นภาษาไทยด้วยคำของท่านเอง โดยใช้ AI ที่ท่านเลือก หน้านี้จะสร้างไฟล์สำหรับส่งให้ AI', 'Suttas for the AI': 'พระสูตรสำหรับ AI', 'Nothing yet. Choose suttas or lines in the': 'ยังไม่มี โปรดเลือกพระสูตรหรือบรรทัดในหน้า',
    'Reader': 'อ่านพระสูตร', 'and press “Add to AI”.': 'แล้วกด “ส่งให้ AI”', 'Word choices': 'คำแปลที่เลือก', 'Made on the': 'เลือกได้ที่หน้า', 'page.': '', 'Name of this translation': 'ชื่อของคำแปลนี้', 'My translation, with an AI': 'คำแปลของข้าพเจ้า โดยใช้ AI',
    'It is shown wherever this English can be chosen, and printed in the book.': 'จะแสดงในที่ที่เลือกคำแปลนี้ได้ และพิมพ์ไว้ในหนังสือ', 'Save the file for your AI': 'บันทึกไฟล์สำหรับ AI', 'Then': 'ขั้นต่อไป', 'Give the file to your AI and ask it to do what the file says. One that can make files does best.': 'ส่งไฟล์ให้ AI และขอให้ทำตามที่ไฟล์บอก ควรใช้ AI ที่สร้างไฟล์ได้',
    'Save the one .json file that it gives back.': 'บันทึกไฟล์ .json หนึ่งไฟล์ที่ AI ส่งกลับมา', 'On the': 'ที่หน้า', 'page, press “Load a translation”. If lines are missing, it tells you which.': 'กด “นำเข้าคำแปล” ถ้ามีบรรทัดขาดหายไป หน้านั้นจะบอก (ขณะนี้ยังพิมพ์หนังสือเป็นอักษรไทยไม่ได้)',
    'None: the AI chooses its own words': 'ไม่ใช้: ให้ AI เลือกคำเอง', 'Read it': 'อ่าน', 'Take out': 'เอาออก', 'That is long for one go: most AIs do better with a few suttas at a time.': 'ยาวเกินไปสำหรับครั้งเดียว ควรส่งครั้งละไม่กี่พระสูตร',
    // the Reader
    'Load a full version': 'นำเข้าคำแปลฉบับเต็ม', 'Load another': 'นำเข้าฉบับอื่น', 'Use the site’s English': 'ใช้คำแปลของเว็บไซต์', 'The site’s own English is shown.': 'แสดงคำแปลของเว็บไซต์แทน', 'The site’s own English is used there, or Pāli only where it has none.': 'พระสูตรเหล่านั้นใช้คำแปลของเว็บไซต์แทน หรือพิมพ์เฉพาะบาลีถ้าไม่มีคำแปล', 'Remove': 'ลบออก', 'Name or number, e.g. mn 22, sn 12.2, satipatthana': 'ชื่อหรือเลข เช่น mn 22, sn 12.2, satipatthana', 'Find a sutta': 'ค้นหาพระสูตร', 'Go to the Book Maker': 'ไปหน้าทำหนังสือ', 'Go to the AI Writer': 'ไปหน้าแปลด้วย AI',
    'Reading': 'การอ่าน', 'Show or hide the suttas': 'แสดงหรือซ่อนรายชื่อพระสูตร', 'Previous sutta (P)': 'พระสูตรก่อนหน้า (P)', 'Previous sutta': 'พระสูตรก่อนหน้า', 'Next sutta (N)': 'พระสูตรถัดไป (N)', 'Next sutta': 'พระสูตรถัดไป', 'View': 'มุมมอง', 'Side by side': 'เคียงกัน', 'Interwoven': 'สลับบรรทัด', 'Pāli only': 'บาลีเท่านั้น', 'English only': 'อังกฤษเท่านั้น',
    'Pāli letters:': 'อักษรบาลี:', 'Roman': 'โรมัน', 'Thai': 'ไทย', 'English:': 'อังกฤษ:', 'Peyyāla written out:': 'แสดงเปยยาลเต็ม:', 'Pāli': 'บาลี', 'English': 'อังกฤษ', 'On: the words that the printed text abbreviates are written out. Off: as printed, with its …pe…; a plain … is put where the printed text leaves words out without a mark': 'เปิด: แสดงข้อความที่ฉบับพิมพ์ย่อไว้อย่างเต็ม ปิด: ตามฉบับพิมพ์ มี …pe… และใส่ … ในที่ที่ฉบับพิมพ์ละไว้โดยไม่มีเครื่องหมาย',
    'What to add': 'สิ่งที่จะเพิ่ม', 'Add to book': 'ใส่ในหนังสือ', 'Add to AI': 'ส่งให้ AI', 'Clear lines': 'ยกเลิกบรรทัดที่เลือก', 'The sutta': 'พระสูตร', 'Nothing in the book yet.': 'ยังไม่มีอะไรในหนังสือ', 'Nothing for the AI yet.': 'ยังไม่มีอะไรสำหรับ AI', 'Put in the book': 'ใส่ในหนังสือ', 'No sutta found.': 'ไม่พบพระสูตร',
    'Choose lines: click the first number, then the last': 'เลือกบรรทัด: คลิกเลขแรก แล้วคลิกเลขสุดท้าย', 'Pāli peyyāla written out here': 'แสดงเปยยาลบาลีเต็มตรงนี้', 'English peyyāla written out here': 'แสดงเปยยาลอังกฤษเต็มตรงนี้', 'Pāli: written out; click for …': 'บาลี: แสดงเต็ม คลิกเพื่อย่อ', 'Pāli: as printed; click to write it out': 'บาลี: ตามฉบับพิมพ์ คลิกเพื่อแสดงเต็ม',
    'English: written out; click for …': 'อังกฤษ: แสดงเต็ม คลิกเพื่อย่อ', 'English: as printed; click to write it out': 'อังกฤษ: ย่อไว้ คลิกเพื่อแสดงเต็ม', 'The Pāli has changed since this English was made. Look it over.': 'พระบาลีมีการแก้ไขหลังจากทำคำแปลนี้ โปรดตรวจดู',
    'In English so far: only the passages written out for …pe…, and their originals.': 'ขณะนี้มีคำแปลอังกฤษเฉพาะข้อความที่เติมเต็มแทน …pe… และข้อความต้นทาง', 'Those lines have no Pāli.': 'บรรทัดเหล่านั้นไม่มีพระบาลี', 'Loaded, but this browser cannot remember it for next time.': 'นำเข้าแล้ว แต่เบราว์เซอร์นี้จำไว้ใช้ครั้งต่อไปไม่ได้',
    'No English was found there. Each line must begin with its number, like "mn1:1.1": "Thus have I heard."': 'ไม่พบคำแปลในไฟล์ แต่ละบรรทัดต้องขึ้นต้นด้วยเลข เช่น "mn1:1.1": "Thus have I heard."',
    // the Book Maker
    'In the book': 'ในหนังสือ', 'Canon order': 'เรียงตามพระไตรปิฎก', 'Nothing yet. Choose suttas, whole vaggas or sections in the': 'ยังไม่มี โปรดเลือกพระสูตร ทั้งวรรค หรือบางตอน ในหน้า', 'Load a translation': 'นำเข้าคำแปล', 'Remove loaded translations': 'ลบคำแปลที่นำเข้า', 'Cover': 'ปก', 'Change the cover': 'แก้ไขปก', 'Add a line': 'เพิ่มบรรทัด', 'Auto': 'อัตโนมัติ', 'Fill in the cover from the book again': 'เติมปกจากหนังสืออีกครั้ง',
    'Changed by hand, so it no longer follows the book. “Auto” fills it in again from the book.': 'แก้ไขเองแล้ว จึงไม่เปลี่ยนตามหนังสือ กด “อัตโนมัติ” เพื่อเติมใหม่จากหนังสือ', 'Large': 'ใหญ่', 'Medium': 'กลาง', 'Small': 'เล็ก', 'Normal': 'ปกติ', 'Bold': 'หนา', 'Italic': 'เอียง', 'Bold italic': 'หนาเอียง', 'Up': 'ขึ้น', 'Down': 'ลง',
    'Book': 'หนังสือ', 'Text': 'เนื้อหา', 'Pāli with English': 'บาลีพร้อมอังกฤษ', 'Pāli only, in paragraphs': 'บาลีเท่านั้น เป็นย่อหน้า', 'Pāli peyyāla': 'เปยยาลบาลี', 'written out': 'แสดงเต็ม', 'as printed (…pe…)': 'ตามฉบับพิมพ์ (…pe…)', 'English peyyāla': 'เปยยาลอังกฤษ', 'abbreviated (…)': 'ย่อ (…)', 'Shape': 'รูปเล่ม', 'Folded booklet': 'สมุดพับครึ่ง', 'Full pages': 'เต็มหน้า',
    'Paper': 'กระดาษ', 'Font': 'แบบอักษร', 'Pāli size': 'ขนาดอักษรบาลี', 'English size': 'ขนาดอักษรอังกฤษ', 'Spacing': 'ระยะห่าง', 'x-tight': 'ชิดมาก', 'tight': 'ชิด', 'normal': 'ปกติ', 'Each sutta': 'แต่ละพระสูตร', 'follows on': 'ต่อเนื่องกัน', 'starts a new page': 'ขึ้นหน้าใหม่', 'Contents page': 'หน้าสารบัญ', 'no': 'ไม่มี', 'yes': 'มี', 'Signatures': 'ยก',
    'one, all sheets together': 'ยกเดียว รวมทุกแผ่น', '3 sheets each': 'ยกละ 3 แผ่น', '4 sheets each': 'ยกละ 4 แผ่น', '5 sheets each': 'ยกละ 5 แผ่น', '6 sheets each': 'ยกละ 6 แผ่น', 'Make the book': 'ทำหนังสือ', 'The .tex file': 'ไฟล์ .tex', 'Formatted book': 'หนังสือที่จัดรูปแบบแล้ว', 'Text only': 'เฉพาะข้อความ',
    'Only the Pāli and English pairs, to \\input in your own LaTeX document': 'เฉพาะคู่บาลีและอังกฤษ สำหรับ \\input ในเอกสาร LaTeX ของท่าน', 'Save as .tex (LaTeX)': 'บันทึกเป็น .tex (LaTeX)', 'Open for printing': 'เปิดเพื่อพิมพ์', 'Save print sheets': 'บันทึกแผ่นพิมพ์', 'Save reading copy': 'บันทึกฉบับอ่าน', 'Preview': 'ดูตัวอย่าง', 'Print sheets': 'แผ่นพิมพ์', 'Reading copy': 'ฉบับอ่าน',
    'Previous page': 'หน้าก่อน', 'Next page': 'หน้าถัดไป', 'Page': 'หน้า', 'Smaller': 'ย่อ', 'Larger': 'ขยาย', 'Zoom': 'ขนาดที่แสดง', 'Fit width': 'พอดีความกว้าง', 'Full page': 'เต็มหน้า', 'Actual size': 'ขนาดจริง', 'Facing pages': 'หน้าคู่', 'Full screen': 'เต็มจอ', 'Leave full screen': 'ออกจากเต็มจอ', 'The book': 'หนังสือ', 'Earlier': 'เลื่อนขึ้น', 'Later': 'เลื่อนลง', 'Which English': 'คำแปลอังกฤษฉบับใด', 'different ones': 'หลายฉบับ',
    'Making the book…': 'กำลังทำหนังสือ…', 'Making the book. A large one can take a minute…': 'กำลังทำหนังสือ เล่มใหญ่อาจใช้เวลาหนึ่งนาที…', 'Loading. The first visit takes longest.': 'กำลังโหลด ครั้งแรกจะนานที่สุด', 'The typesetter could not start. Try an up-to-date browser.': 'ระบบจัดหน้าเริ่มทำงานไม่ได้ โปรดใช้เบราว์เซอร์รุ่นใหม่', 'Removed.': 'ลบแล้ว', 'complete': 'ครบ',
    'This book is too long to make in one piece. Make it as two or more volumes, with fewer suttas in each.': 'หนังสือนี้ยาวเกินกว่าจะทำเป็นเล่มเดียว โปรดแบ่งเป็นสองเล่มขึ้นไป', 'Saved as a LaTeX file. Build it with: latexmk -lualatex': 'บันทึกเป็นไฟล์ LaTeX แล้ว สร้างเอกสารด้วย: latexmk -lualatex',
    'Saved: the text only. Put it in your own document with \\input or \\include; the top of the file says how to set its look.': 'บันทึกเฉพาะข้อความแล้ว ใส่ในเอกสารของท่านด้วย \\input หรือ \\include วิธีกำหนดรูปแบบอยู่ที่ต้นไฟล์', 'Print on both sides, flip on the long edge, at actual size (100%).': 'พิมพ์สองหน้า พลิกตามด้านยาว ขนาดจริง (100%)', 'Fold all the sheets together.': 'พับทุกแผ่นรวมกัน',
    'Print at actual size (100%).': 'พิมพ์ขนาดจริง (100%)', 'Load the new file in the Reader, or choose another English.': 'โปรดนำเข้าไฟล์ใหม่ในหน้าอ่านพระสูตร หรือเลือกคำแปลอื่น', 'Load the new file.': 'โปรดนำเข้าไฟล์ใหม่', 'Look it over.': 'โปรดตรวจดู', 'Lines that all have English can be added as a section in the Reader.': 'บรรทัดที่มีคำแปลครบ เพิ่มเป็นตอนได้ในหน้าอ่านพระสูตร', 'Ask your AI for them, then load its file again.': 'โปรดขอจาก AI แล้วนำเข้าไฟล์อีกครั้ง',
  };
  const many = s => s.replace(/(\d+) suttas?/g, '$1 พระสูตร').replace(/(\d+) sections?/g, '$1 ตอน').replace(/ and /g, ' และ ').replace(/ to /g, ' ถึง ').replace(/^This sutta/, 'พระสูตรนี้').replace(/^This section/, 'ตอนนี้').replace(/^All (\d+)/, 'ทั้ง $1').replace(/^(\d+) of (\d+)/, '$1 ใน $2');
  const MONTHS = { January: 'มกราคม', February: 'กุมภาพันธ์', March: 'มีนาคม', April: 'เมษายน', May: 'พฤษภาคม', June: 'มิถุนายน', July: 'กรกฎาคม', August: 'สิงหาคม', September: 'กันยายน', October: 'ตุลาคม', November: 'พฤศจิกายน', December: 'ธันวาคม' };
  const P = [      // [pattern, Thai]: what the scripts put together
    [/^([^*:]+) \*$/, (m, x) => Object.hasOwn(D, x) ? `${D[x]} *` : m], [/^([^:]+): ([\d.]+%)$/, (m, x, n) => Object.hasOwn(D, x) ? `${D[x]}: ${n}` : m],
    [/^([\d,]+) of ([\d,]+) words of Pāli$/, '$1 จาก $2 คำบาลี'], [/^([\d.]+%) of ([\d,]+) words$/, '$1 จาก $2 คำ'], [/^([\d,]+) of ([\d,]+)$/, '$1 จาก $2'], [/^Still to translate: ([\d,]+) words\.$/, 'ยังต้องแปลอีก $1 คำ'], [/^Everything: (.+)$/, 'ทั้งหมด: $1'],
    [/^State of (\d+) (\w+) (\d{4})\.$/, (_, d, m, y) => `ข้อมูล ณ วันที่ ${d} ${MONTHS[m]} พ.ศ. ${+y + 543}`],
    [/^All (\d+) done$/, 'ครบทั้ง $1 คำแล้ว'], [/^(\d+) of (\d+) done$/, 'เลือกแล้ว $1 จาก $2 คำ'], [/^✓ (.*)$/, '✓ $1'], [/^More from the dictionary \((\d+)\)$/, 'เพิ่มเติมจากพจนานุกรม ($1)'],
    [/^Take (.+?) off this list(, with your choice for it)?\?$/, (_, w, c) => `เอา ${w} ออกจากรายการ${c ? ' พร้อมคำที่เลือกไว้' : ''}หรือไม่`], [/^The list could not be loaded: (.*)$/, 'นำเข้ารายการไม่ได้: $1'], [/^Loaded: ([\d]+) words?, (\d+) choices?\.$/, 'นำเข้าแล้ว: $1 คำ เลือกแล้ว $2 คำ'],
    [/^(\d+) more in the file are for words not on the list, so they were left out\.$/, 'อีก $1 คำในไฟล์ไม่อยู่ในรายการ จึงไม่ได้นำเข้า'], [/^in ([\d,]+) lines( \(the same form is often another word or sense\))?$/, (_, n, m) => `พบใน ${n} บรรทัด${m ? ' (รูปเดียวกันมักเป็นคำอื่นหรือความหมายอื่น)' : ''}`],
    [/^For the AI: (.*?)(\.?)$/, (_, x) => `สำหรับ AI: ${many(x)}`], [/^In the book: (.*?)(\.?)$/, (_, x) => `ในหนังสือ: ${many(x)}`], [/^(.+) \((\d+) of (\d+) decided\)$/, '$1 (เลือกแล้ว $2 จาก $3 คำ)'], [/^Saved: ([\d,]+) lines\.$/, 'บันทึกแล้ว: $1 บรรทัด'],
    [/^It did not work: (.*)$/, 'ทำไม่สำเร็จ: $1'], [/^The suttas could not be loaded: (.*)$/, 'โหลดพระสูตรไม่ได้: $1'], [/^Take out: (.*)$/, 'เอาออก: $1'], [/^(Earlier|Later): (.*)$/, (_, a, b) => `${D[a]}: ${b}`], [/^Put (.+) in the book$/, 'ใส่ $1 ในหนังสือ'],
    [/^All of (.+) \((\d+)\)$/, 'ทั้งหมดของ $1 ($2)'], [/^The whole of (.+?)( is there too\.)?$/, (_, x, y) => y ? `มี ${x} ทั้งพระสูตรอยู่แล้วด้วย` : `${x} ทั้งพระสูตร`], [/^and (\d+) more: type more of the name$/, 'และอีก $1 รายการ โปรดพิมพ์ชื่อเพิ่ม'], [/^and (\d+) more$/, 'และอีก $1'],
    [/^(.+?),? is (already )?in the (book|list for the AI)\.$/, (_, x, a, w) => `${many(x)} อยู่ใน${w === 'book' ? 'หนังสือ' : 'รายการสำหรับ AI '}แล้ว`], [/^(\d+) lines? ha(?:s|ve) no English yet\.$/, 'ยังไม่มีคำแปลอังกฤษ $1 บรรทัด'], [/^(.+) has no English of this sutta yet\.$/, '$1 ยังไม่มีคำแปลอังกฤษของพระสูตรนี้'],
    [/^“(.+)” no longer fits the Pāli of this sutta\.$/, '“$1” ไม่ตรงกับพระบาลีปัจจุบันของพระสูตรนี้'], [/^“(.+)” has no English of this sutta\.$/, '“$1” ไม่มีคำแปลของพระสูตรนี้'], [/^Your own English is in use: (.+)$/, 'กำลังใช้คำแปลของท่านเอง: $1'], [/^Your own English, not in use: (.+)$/, 'คำแปลของท่านเอง (ไม่ได้ใช้อยู่): $1'], [/^Your own English is chosen for (\d+) of (\d+): (.+)$/, 'เลือกใช้คำแปลของท่านเอง $1 จาก $2: $3'], [/^Loaded: English of (\d+) suttas?\.$/, 'นำเข้าแล้ว: คำแปล $1 พระสูตร'], [/^(\d+) lines? ha(?:s a number|ve numbers) that no sutta here has: left out\.$/, 'มี $1 บรรทัดที่เลขไม่ตรงกับพระสูตรใด จึงไม่ได้นำเข้า'],
    [/^(“.+”) no longer fits the Pāli of (.+?)(?: and (\d+) more)?\.$/, (_, x, l, k) => `${x} ไม่ตรงกับพระบาลีปัจจุบันของ ${l}${k ? ` และอีก ${k} พระสูตร` : ''}`], [/^(.+): no English, so printed in Pāli only\.$/, (_, n) => `${many(n)}: ไม่มีคำแปลอังกฤษ จึงพิมพ์เฉพาะบาลี`], [/^(.+): only the passages written out for …pe… are in English so far, so (?:it is|they are) printed in Pāli only\.$/, (_, n) => `${many(n)}: มีคำแปลเฉพาะข้อความที่เติมแทน …pe… จึงพิมพ์เฉพาะบาลี`],
    [/^(.+?): (\d+) lines? ha(?:s|ve) no English yet(?:, from (.+) on)?, so printed in Pāli only\.$/, (_, r, n, f) => `${r}: ยังไม่มีคำแปล ${n} บรรทัด${f ? ` ตั้งแต่ ${f}` : ''} จึงพิมพ์เฉพาะบาลี`], [/^(.+): the Pāli has changed since this English was made\.$/, (_, n) => `${many(n)}: พระบาลีมีการแก้ไขหลังจากทำคำแปลนี้`], [/^And (\d+) more: lines have no English yet, so printed in Pāli only\.$/, (_, n) => `และอีก ${n} รายการ: บางบรรทัดยังไม่มีคำแปลอังกฤษ จึงพิมพ์เฉพาะบาลี`],
    [/^(.+): the Pāli and English lines were matched by computer and not yet checked by hand\.$/, (_, n) => `${many(n)}: บรรทัดบาลีกับอังกฤษจับคู่ด้วยคอมพิวเตอร์ ยังไม่ได้ตรวจด้วยคน`], [/^(.+): the passages written out where the Pāli abbreviates \(…pe…\) are not yet checked by hand\.$/, (_, n) => `${many(n)}: ข้อความที่เติมเต็มแทน …pe… ยังไม่ได้ตรวจด้วยคน`],
    [/^Peyyāla: (\d+) places? (?:is|are) printed as you set (?:it|them) in the Reader, whatever is chosen below\.$/, 'เปยยาล: มี $1 แห่งที่จะพิมพ์ตามที่ท่านตั้งไว้ในหน้าอ่านพระสูตร ไม่ว่าจะเลือกอย่างไรด้านล่าง'], [/^(\d+) sheets of (.+)\.$/, '$2 จำนวน $1 แผ่น'], [/^(US Letter|A4) pages\.$/, 'หน้าขนาด $1'],
    [/^Fold every (\d) sheets together, then stack the signatures in order\.$/, 'พับทีละ $1 แผ่นรวมกัน แล้วเรียงยกซ้อนตามลำดับ'], [/^of (\d+)$/, 'จาก $1'], [/^((?:DN|MN|SN|AN|Dhp|Ud|Iti|Snp|Khp|Thag|Thig) \S+) to ((?:DN|MN|SN|AN|Dhp|Ud|Iti|Snp|Khp|Thag|Thig) \S+)$/, '$1 ถึง $2'], [/^(.+?): (\d+) lines? missing(?:, from (.+) on)?$/, (_, r, n, f) => `${r}: ขาด ${n} บรรทัด${f ? ` ตั้งแต่ ${f}` : ''}`], [/^(.+): complete$/, '$1: ครบ'], [/^Loaded “(.+)”\.$/, 'นำเข้า “$1” แล้ว'],
    [/^Remove the loaded English of (\d+) suttas? from this browser\? The files on your computer stay\.$/, 'ลบคำแปลที่นำเข้า $1 พระสูตรออกจากเบราว์เซอร์นี้หรือไม่ ไฟล์ในเครื่องของท่านยังอยู่'], [/^The preview could not be shown: (.*)$/, 'แสดงตัวอย่างไม่ได้: $1'], [/^The typesetter could not start: (.*)$/, 'ระบบจัดหน้าเริ่มทำงานไม่ได้: $1'],
    [/^English of (.+)$/, 'คำแปลอังกฤษของ $1'], [/^Cover, box (\d+)$/, 'ปก ช่องที่ $1'], [/^(Size|Style) of box (\d+)$/, (_, a, n) => `${a === 'Size' ? 'ขนาด' : 'แบบ'}ของช่องที่ ${n}`], [/^(Up|Down): box (\d+)$/, (_, a, n) => `${D[a]}: ช่องที่ ${n}`],
  ];
  const one = s => {
    if (Object.hasOwn(D, s)) return D[s];
    for (const [re, to] of P) if (re.test(s)) return s.replace(re, to);
    return null;
  };
  function say(s) {                                // the Thai of a text, else the text itself
    const key = s.replace(/\s+/g, ' ').trim();
    if (key === '.') return '';                    // after a link: Thai has no full stop
    if (!/[A-Za-z]/.test(key)) return s;
    let to = Object.hasOwn(D, key) ? D[key] : /[.?] \S/.test(key) ? null : one(key);      // several sentences: each by itself, below
    if (to === null) for (const [cut, glue] of [[/\n/, '\n'], [/ · /, ' · '], [/(?<=[.?]) (?=\S)/, ' ']]) {
      const parts = (glue === '\n' ? s : key).split(cut);
      if (parts.length < 2) continue;
      const got = parts.map(x => glue === ' ' ? one(x.trim()) : say(x));
      if (got.some((x, i) => x !== null && x !== parts[i])) { to = got.map((x, i) => x ?? parts[i]).join(glue); break; }
    }
    to ??= one(key);
    return to === null ? s : (/^\s/.test(s) ? ' ' : '') + to + (/\s$/.test(s) ? ' ' : '');
  }
  if (th) globalThis.T = say;

  // ---- the page
  const NOT = '#list summary > span:not(.n), #text .p, #text .e, #text .no, #text h2, #text .sub, #list .leaf span, textarea, #cover-text, #order li > a, #order li > span, #word, #opts span, #examples p, #says tbody th, #says tbody td > span, #name:not(input), script, style, [data-raw]';
  const ATTR = ['title', 'placeholder', 'aria-label'];
  function change(n) {
    if (n.nodeType === 3) {
      const to = n.parentElement?.closest(NOT) ? n.data : say(n.data);
      if (to !== n.data) n.data = to;
    } else if (n.nodeType === 1) for (const a of ATTR) if (n.hasAttribute(a)) { const v = n.getAttribute(a), to = say(v); if (to !== v) n.setAttribute(a, to); }
  }
  const inBar = n => !!(n.nodeType === 1 ? n : n.parentElement)?.closest('#look, nav, .bar');
  function all(root) {
    const only = document.body?.hasAttribute('data-english'), w = document.createTreeWalker(root, 5);      // Pali Issues and the like: only the bar is in Thai
    for (let n = root; n; n = w.nextNode()) if (!only || inBar(n)) change(n);
  }
  if (th) new MutationObserver(ms => {
    for (const m of ms) if (m.type === 'childList') m.addedNodes.forEach(all); else if (!document.body?.hasAttribute('data-english') || inBar(m.target)) change(m.target);
  }).observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR });
  document.addEventListener('DOMContentLoaded', () => {
    const look = document.getElementById('look');
    if (look) {
      const b = Object.assign(document.createElement('button'), { type: 'button', id: 'lang', textContent: th ? 'English' : 'ไทย', lang: th ? 'en' : 'th' });
      b.dataset.raw = '';
      b.onclick = () => { if (keep(th ? 'en' : 'th')) location.reload(); else location.search = `?lang=${th ? 'en' : 'th'}`; };
      look.before(b);
    }
    if (th && document.body.hasAttribute('data-english')) {
      const p = Object.assign(document.createElement('p'), { className: 'only', textContent: 'หน้านี้มีเฉพาะภาษาอังกฤษ' });
      document.querySelector('main').prepend(p);
    }
  });
})();
