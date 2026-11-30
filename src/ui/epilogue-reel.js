// In flight order. Dates on the strips identify the poem; the plate captions
// date the actual exposure (notably the 1977 ground photographs at the end).
const A='assets/archive/';
const reel=(id,poster,video,credit,source)=>({id,poster:A+poster,video:video?A+video:null,credit,source});
export const plates=[
 reel('launch','end-launch.webp','voyager-launch.mp4','NASA / JPL','https://www.jpl.nasa.gov/videos/voyager-1-launches/'),
 reel('jupiter','end-jupiter.webp','end-jupiter.mp4','NASA / JPL','https://science.nasa.gov/resource/voyager-blue-movie/'),
 reel('saturn','end-saturn.webp',null,'NASA / JPL','https://science.nasa.gov/resource/departing-saturn-2/'),
 reel('earth','pale-blue-dot-display.jpg',null,'NASA / JPL-Caltech','https://science.nasa.gov/photojournal/pale-blue-dot-revisited/'),
 reel('plasma','plasma-spectrum.jpg','interstellar-plasma-compact.mp4','NASA / JPL-Caltech / University of Iowa','https://space.physics.uiowa.edu/plasma-wave/voyager/v1pws_interstellar_epo.html'),
 reel('assembly','end-record-mount.webp',null,'NASA / JPL-Caltech','https://science.nasa.gov/gallery/the-making-of-the-voyager-golden-record/'),
 reel('record','end-record-cover.webp',null,'NASA / JPL-Caltech','https://science.nasa.gov/gallery/the-making-of-the-voyager-golden-record/')
];
// The local excerpt is an Earth recording carried on the disc, not a radio signal from Voyager.
export const goldenRecord={
 file:'assets/audio/golden-record-greetings.ogg',
 source:'https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/',
 copy:'https://commons.wikimedia.org/wiki/File:Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3'
};
export const epilogue={
 en:{
  verses:[
   ['5 September 1977 · Cape Canaveral','Everyone on the beach looked up.','The sea went on breaking behind them.','A little of that sound had been cut into a groove.','It went up with the rocket.'],
   ['1979 · Jupiter','Turn the pictures like the leaves of a book.','One white cloud overtakes another.','So far from any shore, we find ourselves','reaching for a word we know: a current.'],
   ['1980 · Titan and Saturn','Titan kept its ground under a veil of haze.','Four days past Saturn, Voyager looked back.','A crescent shone through the rings.','We had never seen goodbye from that side.'],
   ['14 February 1990 · Looking home','In a streak of stray sunlight, one bright speck.','Not enough of Earth to make out a single face.','Yet when the picture reached that speck,','people bent over it, looking for themselves.'],
   ['2012–13 · Interstellar space','The cameras had long been quiet.','An antenna still felt the thin plasma tremble.','On Earth, someone played the signal back.','There was more than one way to see.'],
   ['One light-day · A letter home','Call home from here. A day will pass','before the first syllable arrives.','In an old photograph, two people fasten a record','to the side of a machine. Such ordinary hands.'],
   ['Beyond the signal · A possible future','One day the radio will fall silent.','That is not where the journey stops.','In some forty thousand years its path may pass another star.','If someone lowers the needle then,','what will they make of the sound of the sea?']
  ],
  captions:['Liftoff, seen from the ground · 5 Sep 1977','Jupiter approaching · 66 blue-filter exposures, Jan–Feb 1979','Looking back at Saturn · 16 Nov 1980','Pale Blue Dot · 1990 exposure, reprocessed in 2020','Plasma waves · 2012–13 instrument data, time compressed','From the workshop · mounting the Golden Record, 1977','The Golden Record cover · ground photograph, not a view from the future'],
  pause:'Pause',play:'Play',replay:'Read again',prev:'Previous verse',next:'Next verse',last:'Last verse',music:'Local audio…',musicTip:'Read from the beginning with a file from your device. Nothing is uploaded.',localTrack:'Local audio',restore:'Use Golden Record',archiveTrack:'Golden Record · Greetings from Earth',audioNote:'An excerpt from the greetings in 55 languages, recorded on Earth and carried aboard both Voyagers in 1977. These are human voices, not a signal received from the spacecraft.',recordingCopy:'Source recording',badFile:'That file could not be played. Returning to the Golden Record.',unavailable:'The Golden Record audio is unavailable. The poem can still play.',blocked:'Select Play to hear the audio.',sources:'Archive notes',resume:'Stay with Voyager',journal:'Journal',home:'Title screen',poem:'Voyager 1 · closing poem',transport:'Poem playback',film:'Archival footage',photos:'Images sent home and photographs from the ground',future:'With its present trajectory, Voyager 1 is expected to pass roughly 1.7 light-years from another star in about 40,000 years. This is a projection, not a photograph of a future encounter.'
 },
 'zh-CN':{
  verses:[
   ['1977 年 9 月 5 日 · 卡纳维拉尔角','海滩上的人都仰起了头。','在他们身后，海浪还在一遍遍拍岸。','有一点浪声，早已被刻进一道细槽，','跟着火箭升了空。'],
   ['1979 年 · 木星','把木星的照片一张张翻过去。','看，那条白云赶上了前面的一条。','离海岸已经这么远，我们还是脱口说出','一个从水里学来的词：涡流。'],
   ['1980 年 · 泰坦与土星','泰坦把地面藏在了雾里。','飞过土星四天后，它回头看了一眼。','一弯细细的光，透过了星环。','原来从那一侧看，告别是这个样子。'],
   ['1990 年 2 月 14 日 · 回望故乡','一束漏进镜头的阳光里，有一粒亮点。','那么小的地球，辨不出任何人的脸。','可当照片传回那个亮点，','竟有人俯下身，在里面找自己。'],
   ['2012–2013 年 · 星际空间','相机早已关上了。','一根天线，仍能感到稀薄的等离子体在颤动。','在地球上，有人把这段信号放给人听。','原来，看见还有另一种办法。'],
   ['一光日 · 寄往地球','从这里朝家里喊一声，','要过一整天，第一个音节才能抵达。','旧照片里，两个人正把唱片装上船身。','原来送它这么远的，是这样平常的两双手。'],
   ['信号以外 · 一种可能的未来','总有一天，地球的天线会再也听不见它。','但它并不会停在那里。','约四万年后，它或许会经过另一颗恒星。','如果那时，有谁轻轻放下唱针，','他们会怎样称呼海浪的声音？']
  ],
  captions:['从地面拍下的升空 · 1977 年 9 月 5 日','接近木星 · 66 帧蓝滤镜影像，1979 年 1–2 月','飞离土星后的回望 · 1980 年 11 月 16 日','暗淡蓝点 · 1990 年拍摄，2020 年重新处理','等离子体波 · 2012–2013 年仪器记录，时间已压缩','回看地面档案 · 1977 年装配金唱片','金唱片封套 · 地面档案照片，并非未来相遇的影像'],
  pause:'暂停',play:'播放',replay:'重读',prev:'上一节',next:'下一节',last:'直接看末节',music:'本机音频…',musicTip:'选取本机音频，从第一节重读，不会上传。',localTrack:'本机音频',restore:'恢复金唱片',archiveTrack:'金唱片 · 来自地球的问候',audioNote:'这段人声节选自金唱片收录的 55 种语言问候语。它们录制于地球，1977 年随两艘旅行者探测器启程，并非飞船从太空传回的声音。',recordingCopy:'录音来源',badFile:'无法播放所选文件，已切回金唱片问候语。',unavailable:'金唱片录音暂时无法播放，仍可继续读诗。',blocked:'请按「播放」收听录音。',sources:'影音出处',resume:'继续随船航行',journal:'航行日志',home:'返回标题页',poem:'旅行者一号 · 片尾诗',transport:'片尾播放控制',film:'历史影像',photos:'探测器传回的影像与地面档案',future:'按目前轨迹推算，约四万年后旅行者一号会在距另一颗恒星约 1.7 光年处经过。这不是抵达那颗恒星，也没有这场未来相遇的照片。'
 }
};
