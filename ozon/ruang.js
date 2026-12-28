// Data ruangan, dipakai bersama oleh denah-ozon.html dan map-ozon.html. Satuan meter.
// ruang: [x, z, lebar, dalam, nama pendek, nama, uraian, menit video, tebakan?]   z kecil = sisi bukit, z besar = sisi depan
// pintu: [sumbu dinding, posisi dinding, dari, sampai, tinggi bukaan, tinggi ambang]   ambang > 0 berarti jendela
// Gedung diperluas: angka ruangan di bawah memakai ukuran lama, lalu ruang kosong disisipkan di jalur [dari, sampai, tambahan meter].
// Jalurnya dipilih supaya tidak memotong tangga, menara, dan bar. WX/WZ: ukuran lama ke dunia, IX/IZ: kebalikannya. Area villa tidak terkena.
var SISIPX=[[2.4,2.9,3],[17.15,17.55,5],[30.45,30.85,5],[32.35,32.8,4],[44.7,45.2,3]],SISIPZ=[[6.6,7.4,3],[16.6,17.6,5],[28.65,28.95,2]];
var sisip=(S,v)=>{let t=v;for(const [a,b,d] of S)t+=v<=a?0:v>=b?d:d*(v-a)/(b-a);return t},cabut=(S,v)=>{let o=0;for(const [a,b,d] of S){if(v<=a+o)return v-o;if(v<b+o+d)return a+(v-a-o)*(b-a)/(b-a+d);o+=d}return v-o};
var WX=v=>sisip(SISIPX,v),WZ=v=>sisip(SISIPZ,v),IX=v=>cabut(SISIPX,v),IZ=v=>cabut(SISIPZ,v);
var LANTAI=[
{t:'Lantai 1',y:0,say:'Pintu depan ada di bawah gambar, bukit di atas. Cahaya siang berhenti di lobi.',ruang:[
[19,33,10,8,'Kanopi','Kanopi depan','Atap genteng segitiga. Sisi depannya ditutup tembok bergrafiti, jadi masuknya dari samping.','0:40'],
[19,29,10,4,'Teras','Tangga teras dan pilar','Beberapa anak tangga lebar, pilar, dan dinding cermin kotak-kotak di kanan.','1:20'],
[17,23,14,6,'Lobi','Lobi oranye','Panel kayu oranye, lantai penuh puing. Bukaan ke aula dibuat sesuai garis yang kamu tandai.','2:00'],
[2,23,15,8,'Ruang kiri','Ruang samping kiri','Terang, dindingnya jebol. Hanya terlihat dari pintu lobi.','2:12'],
[31,23,15,8,'Ruang kanan','Ruang samping kanan','Tidak terekam. Ditebak dari bentuk muka gedung yang simetris.','',1],
[2,3,44,20,'Aula utama','Aula utama','Diperluas jadi sekitar 64 x 28 meter. Hitam bekas terbakar, tiang bergalur, setinggi dua lantai. Plafonnya bergambar planet dan bintang.','2:30'],
[34,9,7,7,'Menara','Menara oranye','Panggung bundar bertingkat. Kemungkinan besar booth DJ.','2:52'],
[4,10,13,3,'Bar','Meja bar','Meja panjang bermotif gelombang, lemari kayu di belakangnya.','3:24'],
[2,19.8,10,3.2,'Tangga','Tangga utama','Tangga keramik merah muda ke lantai 2, di pojok yang kamu lingkari. Di video, dari sini kalian langsung tiba di room depan.','4:30'],
[12.3,20.6,2.6,2.4,'','Pintu gelap di samping tangga','Kusen pintu di kiri tangga. Isinya tidak terekam. Dari posisinya, kemungkinan tembus ke ruang samping kiri.','4:30',1],
[33,3,13,5,'Toilet','Toilet lantai 1','Di belakang menara, sesuai keteranganmu. Isinya ditiru dari toilet lantai 2.',''],
[17.3,7.5,14.7,9.5,'Lantai dansa','Lantai dansa','Tambahan desain di tengah aula, ikut diperbesar, dengan rangka lampu dan bola disko di atasnya.','',1],
[33,18,12,4,'Sofa','Sudut sofa','Tambahan desain, supaya aula yang lebih lebar terisi.','',1]],
pintu:[['z',23,20,28,3],['z',23,12.6,14.2],['x',17,25,26.6],['x',31,25,26.6],['z',29,19.4,28.6,3.1],['z',8,43,44.4],
['z',31,4,6,2.4,.45],['z',31,8.5,10.5,2.4,.45],['z',31,13,15,2.4,.45],['z',31,33,35,2.4,.45],['z',31,37.5,39.5,2.4,.45],['z',31,42,44,2.4,.45]]},
{t:'Lantai 2',y:4,say:'Jalur balkon mengelilingi aula tanpa pagar pembatas. Salah langkah, langsung jatuh ke aula.',ruang:[
[10,8,32,10,'Lubang aula','Lubang ke aula','Teks video: "Beginilah tampak diskotik dari lantai 2".','6:38'],
[12,18,34,5,'Balkon','Balkon depan','Jalur penuh puing dengan dinding hitam di satu sisi.','6:06'],
[2,18,10,5,'Tangga','Kepala tangga utama','Titik tiba dari lantai 1. Ada jendela berteralis di dinding luar.','4:54'],
[17,25,14,6,'Room depan','Room bagian depan','Kosong dan terang. Jendelanya tepat di atas atap kanopi.','5:24'],
[31,25,15,6,'Room runtuh','Room yang runtuh','Dinding mengelupas, lemari roboh, satu jendela ke luar.','6:18'],
[2,25,15,6,'Room kiri','Room samping kiri','Tidak terekam. Ditebak dari jendela di muka gedung.','',1],
[0.8,23,46.4,2,'Balkon tengah','Balkon tengah','Sesuai garis biru yang kamu tandai. Memanjang dari ujung kiri ke ujung kanan, di antara tangga dan room depan. Kedua ujungnya menjorok ke luar gedung, pagarnya sudah roboh.',''],
[33,3,13,5,'Toilet','Toilet lantai 2','Keramik putih, tepi mosaik biru, air masih menetes. Ditaruh tepat di atas toilet lantai 1.','6:52'],
[2,8,8,10,'Bundar','Balkon bundar','Meja melengkung menghadap aula, lantainya penuh puing.','8:00'],
[2,3,8,5,'Lorong','Lorong hitam','Lorong sempit menuju tangga berikutnya.','8:02'],
[10,3,7,2,'','Tangga ke lantai 3','Keramik merah muda juga, berakhir di ruang berdinding kuning.','8:56'],
[17,3,16,5,'Balkon belakang','Balkon belakang','Penghubung lorong hitam dan toilet. Bentuknya perkiraan.','',1],
[42,8,4,10,'Balkon','Balkon kanan','Jalur balkon di sisi kanan aula, sesuai lingkaranmu. Menghubungkan toilet dan balkon depan, tanpa pagar.',''],
[10,5,7,3,'Jalur','Jalur di samping tangga','Tepi aula di sebelah tangga ke lantai 3. Tanpa pagar juga.','',1]],
pintu:[['z',25,22,23.6],['z',25,35,36.6],['z',25,14,15.4],['z',23,13,19.4,2.9],['z',23,20.4,27,2.9],['z',23,28,34.6,2.9],['z',23,35.6,44.6,2.9],['x',2,23.3,24.7,2.4],['x',46,23.3,24.7,2.4],['x',33,5,6.3],['z',8,43,44.4],['z',8,3.5,5.1],['x',10,3.2,7.4,2.6],
['x',2,20.4,22.2,2.6,1.2],['z',31,4,6,2.4,.4],['z',31,8.5,10.5,2.4,.4],['z',31,13,15,2.4,.4],['z',31,20,22.5,2.4,.4],['z',31,25.5,28,2.4,.4],['z',31,33,35,2.4,.4],['z',31,37.5,39.5,2.4,.4],['z',31,42,44,2.4,.4]]},
{t:'Lantai 3',y:8,say:'Lantai karaoke. Dua lorong panjang tersambung di ujung kiri dan kanan, jadi jalannya satu putaran penuh.',ruang:[
[2,12,44,2.5,'Lorong karaoke','Lorong karaoke','Lorong putih panjang dengan pintu di kedua sisi. Paling cocok untuk adegan kejar-kejaran.','9:44'],
[2,3,18,9,'Ruang kuning','Ruang kuning di ujung tangga','Titik tiba dari lantai 2, tembok jebol.','9:04'],
[5,14.5,9,7,'Karaoke','Room karaoke standar','Sofa dan panel kayu hancur, busa peredam berserakan.','9:36'],
[14,14.5,9,7,'Tanpa atap','Room tanpa atap','Lantai tertutup pecahan asbes, tumbuhan masuk dari atas.','10:06'],
[23,14.5,9,7,'Room biru','Room biru','Dinding biru berjamur dan langit terbuka. Paling mudah diingat pemain.','10:48'],
[32,14.5,11,7,'Panel kayu','Room panel kayu','Gelap, dinding kayu bermotif, plafon masih utuh.','10:42'],
[20,3,8,9,'Gapura','Ruang bergapura','Pintu dengan lengkung hiasan yang sudah pecah.','11:36'],
[28,3,8,9,'Pintu hutan','Pintu ke hutan','Pintu belakang langsung ke pepohonan. Lantai 3 sejajar dengan tanah bukit.','11:06'],
[36,3,10,9,'Tangga lumut','Tangga berlumut','Tangga beton terbuka ke lantai teratas.','12:06'],
[2,21.5,44,2.5,'Lorong depan','Lorong depan','Lorong kedua, sejajar dengan lorong karaoke. Tersambung di kedua ujung.','',1],
[2,24,11,7,'Room 1','Room depan 1','Satu dari empat room di balik muka gedung. Tidak terekam jelas.','',1],
[13,24,11,7,'Room 2','Room depan 2','Satu dari empat room di balik muka gedung. Tidak terekam jelas.','',1],
[24,24,11,7,'Room 3','Room depan 3','Satu dari empat room di balik muka gedung. Tidak terekam jelas.','',1],
[35,24,11,7,'Room 4','Room depan 4','Satu dari empat room di balik muka gedung. Tidak terekam jelas.','',1],
[2,31,44,2,'Balkon depan','Balkon depan','Pagar beton dan tembok oranye, terlihat dari drone.',''],
[2,14.5,3,7,'Kiri','Ujung lorong kiri','Penghubung dua lorong, sesuai lingkaranmu. Dindingnya kuning, dekat tangga turun.',''],
[43,14.5,3,7,'Kanan','Ujung lorong kanan','Penghubung dua lorong, sesuai lingkaranmu. Dindingnya abu berlumut, dekat tangga ke lantai 4.','']],
pintu:[['z',12,8,9.5],['z',12,23,25,2.6],['z',12,28.7,30.1],['z',12,40,41.5],['z',3,33.2,35.2,2.5],['x',20,8,9.4],
['z',14.5,8.5,9.9],['z',14.5,15.2,16.6],['z',14.5,18.4,21.8,2.2,.35],['z',14.5,27,28.4],['z',14.5,36,37.4],
['z',24,6,7.4],['z',24,18,19.4],['z',24,28,29.4],['z',24,39,40.4],['z',31,7,8.4],['z',31,18,19.4],['z',31,29,30.4],['z',31,40,41.4],['z',31,3.5,5.5,2.2,.35],['z',31,14,16,2.2,.35],['z',31,25,27,2.2,.35],['z',31,36,38,2.2,.35]]},
{t:'Lantai 4',y:11.5,say:'Tanpa atap dan penuh pepohonan. Dari deretan jendelanya terlihat lampu malam Batam.',ruang:[
[14,3,32,11.5,'Ruang terbuka','Hutan di lantai 4','Pohon dan semak tumbuh rapat di antara dinding abu-abu dan rangka atap merah.','12:31'],
[14,12,32,2.5,'Jendela kota','Jendela pemandangan kota','Deretan lubang jendela. Malam hari lampu kota terlihat jelas.','22:08'],
[38,4,8,2.5,'Tangga','Tangga berlumut','Datang dari lantai 3.','12:18'],
[23,3,6,3,'Kusen','Kusen besar ke bukit','Pintu kaca tanpa kaca, menghadap tembok penahan.','13:20'],
[23,-5,6,8,'Jembatan','Bekas jembatan ke villa','Jembatannya sudah tidak ada. Di game, ini bisa jadi pintu menuju babak akhir.','13:34']],
pintu:[['z',3,24,28,2.5],['z',14.5,16,20.4,2.5,.5],['z',14.5,22,26.4,2.5,.5],['z',14.5,28,32.4,2.5,.5],['z',14.5,34,38.4,2.5,.5],['z',14.5,40,44.4,2.5,.5]]}];
{const b=v=>Math.round(v*100)/100;for(const L of LANTAI){L.pintu0=L.pintu;L.pintu=L.pintu.map(([a,p,s,e,...q])=>a==='z'?[a,b(WZ(p)),b(WX(s)),b(WX(e)),...q]:[a,b(WX(p)),b(WZ(s)),b(WZ(e)),...q]);L.ruang=L.ruang.map(([x,z,w,h,...q])=>[b(WX(x)),b(WZ(z)),b(WX(x+w)-WX(x)),b(WZ(z+h)-WZ(z)),...q])}}
// Villa di atas bukit. Koordinat lokal; di dunia digeser VILLA_DI. Dari video Explore Mistery #3, diperluas untuk game.
var VILLA_DI={x:-58,y:-27,z:-112};
var VILLA=[
{t:'Villa bawah',y:45.2,atas:48.7,say:'Dicapai lewat jalan menanjak sekitar 100 meter dari sisi kiri Ozon. Susunan ruangnya karangan untuk game.',ruang:[
[18,27,12,11,'Foyer','Foyer villa','Pintu utama di bawah balkon. Lampu gantungnya sudah jatuh ke lantai.','0:15'],
[6,27,12,11,'Ruang tamu','Ruang tamu','Dinding penuh coretan. Perabot masih tertutup kain.','3:10',1],
[30,27,12,11,'Ruang makan','Ruang makan','Pojok depannya sudah runtuh dan terbuka ke hutan. Meja panjangnya masih di tempat.','',1],
[18,16,12,11,'Ruang tengah','Ruang tengah','Tangga ke atas dan pintu lebar ke kolam.','',1],
[30,16,12,11,'Dapur','Dapur','Meja keramik dan jendela belakang.','4:00',1],
[12,16,6,11,'Disemen','Pintu yang disemen','Di video ada pintu yang sudah ditutup semen dan batu. Tidak ada yang tahu isinya.','11:30'],
[6,16,6,11,'Toilet','Toilet villa','Keramik putih penuh coretan biru.','7:32'],
[12,-2,20,10,'Kolam renang','Kolam renang','Mosaik biru, airnya hijau, ada busa mengapung.','0:30'],
[17,-18,10,9.5,'Altar','Altar di balik beringin','Altar batu terbengkalai yang membelakangi kolam. Dari villa hanya terlihat punggung batunya, tertutup pohon beringin.','',1],
[18,38,12,3.5,'Teras','Teras villa','Tiang putih penyangga balkon.','0:15']],
pintu:[['z',38,22.4,25.6,2.8],['z',27,28,29.6],['z',27,18.3,19.7],['x',18,31,33,2.4],['x',30,31,33,2.4],['z',27,35,36.4],['x',30,19,20.6],['x',18,19,20.4],['x',12,20,21.2],['z',16,20,27,2.7],
['z',38,8,11,2.5,.4],['z',38,13,16,2.5,.4],['z',38,32,35,2.5,.4],['x',6,30,34,2.5,.4],['x',42,28.5,31.5,2.5,.4],['z',16,34,37,2.4,1]]},
{t:'Villa atas',y:49,atas:52.3,say:'Lantai atas villa. Balkonnya menghadap jalan masuk.',ruang:[
[18,27,12,11,'Ruang atas','Ruang atas','Terbuka ke balkon.','',1],
[6,27,12,11,'Kamar utama','Kamar utama','Ranjang besar dan lemari yang pintunya terbuka sedikit.','',1],
[30,27,12,11,'Kamar anak','Kamar anak','Dinding pojoknya runtuh, langit terlihat dari ranjang.','',1],
[18,16,12,11,'Lorong atas','Lorong atas','Kepala tangga.','',1],
[30,16,12,11,'Tanpa jendela','Kamar tanpa jendela','Satu kursi menghadap dinding.','',1],
[6,16,12,11,'Kamar mandi','Kamar mandi','Bak mandi yang masih terisi.','',1],
[18,38,12,6,'Balkon','Balkon villa','Pagar putih berpilar bulat, melengkung ke depan.','3:35']],
pintu:[['z',27,28,29.6],['x',18,31,32.4],['x',30,31,32.4],['x',18,19,20.4],['x',30,19,20.4],['z',38,21,27,2.7],
['z',38,8,11,2.4,.4],['z',38,13,16,2.4,.4],['z',38,32,35,2.4,.4],['x',6,30,33,2.4,.4],['x',42,28.5,31.5,2.4,.4]]}];
