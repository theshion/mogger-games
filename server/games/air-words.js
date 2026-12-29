// Everything people read out loud in Dead Air. Short, easy to say, hard to keep a straight face.
export const DIALS = ['Bass', 'Drama', 'Chai level', 'Gossip', 'Rain', 'Reverb', 'Nostalgia', 'Masala', 'Fan speed', 'Regret', 'Moonlight', 'Suspense', 'Crowd noise', 'Heartbeat', 'Attitude', 'Overthinking', 'Main character', 'Sleep debt', 'Static', 'Confidence', 'Bluff', 'Echo depth', 'Neighbour alert', 'Heat'];
export const SWITCHES = ['Red lamp', 'Auntie filter', 'Ceiling fan', 'Rooftop antenna', 'Generator', 'Fog machine', 'Autotune', 'Back door', 'Ghost light', 'Spare fuse', 'Sad violin', 'Neon sign', 'Night mode', 'Lift music', 'Old fridge', 'Second mic', 'Exhaust', 'Blue lamp', 'Tape loop', 'Smoke alarm', 'Rival station', 'Truth filter'];
export const BUTTONS = ['Airhorn', 'Hang up', 'Applause', 'Thunder', 'Plot twist', 'Emergency samosa', 'Wake the intern', 'Record scratch', 'Fake laugh', 'Dial tone', 'Drum roll', 'Cough', 'Panic', 'Next song', 'Rewind', 'Doorbell', 'Dog bark', 'Wrong number', 'Dramatic pause', 'Ad break'];
export const PICKS = [['Playlist', ['Sad', 'Party', 'Old']], ['Moon', ['New', 'Half', 'Full']], ['Weather', ['Snow', 'Fog', 'Clear']], ['Caller mood', ['Angry', 'Crying', 'Sleepy']], ['Chai order', ['Cutting', 'Kadak', 'Ginger']], ['Host voice', ['Deep', 'Husky', 'Fake']], ['Curtains', ['Open', 'Half', 'Shut']], ['Traffic', ['None', 'Jam', 'Wedding']], ['Snack', ['Maggi', 'Chips', 'Toast']], ['Signal colour', ['Green', 'Amber', 'Violet']], ['Exit plan', ['Stairs', 'Roof', 'Window']], ['Excuse', ['Network', 'Battery', 'Sleep']], ['Accent light', ['Low', 'High', 'Strobe']], ['Studio cat', ['In', 'Out', 'Missing']]];
// Numbers 1 to 100, said without the number. The examples are for the computer players.
export const SCALES = [
  { t: 'Sounds at 3 AM', lo: 'Calming', hi: 'Terrifying', x: ['Rain on the window', 'The fridge humming', 'A dog far away', 'The door bell', 'Steps on the roof', 'Somebody breathing under my bed'] },
  { t: 'Texts from your ex', lo: 'Harmless', hi: 'Block at once', x: ['Happy birthday', 'Is this still your number', 'Saw your story', 'I miss the dog', 'You up?', 'I am outside your house'] },
  { t: 'Things to eat at night', lo: 'Sensible', hi: 'A crime', x: ['A glass of water', 'A banana', 'Maggi', 'Cold pizza', 'A whole cake alone', 'Ice cream with pickle'] },
  { t: 'Reasons to leave a voice chat', lo: 'Fair enough', hi: 'Pure lie', x: ['Phone at one percent', 'I have work tomorrow', 'Mum is calling', 'My network is bad', 'The cat pressed the button', 'I am in a tunnel, at home'] },
  { t: 'Ways to spend a holiday', lo: 'Lazy', hi: 'Insane energy', x: ['Sleeping all day', 'A series in bed', 'A walk', 'Cooking for ten', 'A trek', 'A marathon, then a wedding'] },
  { t: 'Things to lose', lo: 'Whatever', hi: 'Life is over', x: ['A pen', 'One sock', 'An umbrella', 'My earphones', 'My wallet', 'My phone, unlocked'] },
  { t: 'First dates', lo: 'Awful', hi: 'Marry me', x: ['They brought their mother', 'A bank queue', 'Coffee, both on the phone', 'Street food', 'A long drive with good songs', 'Rooftop, rain, perfect playlist'] },
  { t: 'Superpowers', lo: 'Useless', hi: 'Rule the world', x: ['Always knowing the time in Peru', 'Never dropping toast', 'Perfect parking', 'Talking to cats', 'Flying', 'Stopping time'] },
  { t: 'Lies we all tell', lo: 'Tiny', hi: 'Unforgivable', x: ['I am five minutes away', 'I read the terms', 'I was just about to call', 'I love this gift', 'I never got your message', 'I never saw your pizza'] },
  { t: 'Group chat moments', lo: 'Peaceful', hi: 'Total war', x: ['Good morning picture', 'Somebody sends a song', 'A poll about dinner', 'Seen by all, no reply', 'Leaked screenshot', 'Wrong message in the wrong group'] },
];
// q: what the crew hears, e: what the Echo hears, a: answers for the computer players.
export const CALLS = [
  { q: 'What do you do when you cannot sleep?', e: 'What do you do when you cannot …?', a: ['Scroll', 'Count sheep', 'Raid the fridge', 'Call a friend'] },
  { q: 'What is the worst thing to hear from a doctor?', e: 'What is the worst thing to hear from a …?', a: ['Oops', 'Interesting', 'Let me google that', 'Hold this'] },
  { q: 'What would you hide before your parents come home?', e: 'What would you … before your parents come home?', a: ['The dishes', 'A friend', 'The bill', 'Everything'] },
  { q: 'What do you always forget when you travel?', e: 'What do you always … when you travel?', a: ['Charger', 'Toothbrush', 'Socks', 'The ticket'] },
  { q: 'What would you never say at a wedding?', e: 'What would you never say at a …?', a: ['Again?', 'I give it a month', 'Where is the food', 'I object'] },
  { q: 'What makes a road trip perfect?', e: 'What makes a … perfect?', a: ['Playlist', 'Tea stops', 'No map', 'Window seat'] },
  { q: 'What do you buy when you are sad?', e: 'What do you … when you are sad?', a: ['Ice cream', 'Shoes', 'Biryani', 'Plants'] },
  { q: 'What would you teach a parrot to say?', e: 'What would you teach a … to say?', a: ['Pay rent', 'Bruh', 'Not my fault', 'Good night'] },
  { q: 'What is in the bag of a ghost?', e: 'What is in the bag of a …?', a: ['A bedsheet', 'Old letters', 'Chains', 'Nothing'] },
  { q: 'What would you do with one hour of invisibility?', e: 'What would you do with one hour of …?', a: ['Free movie', 'Scare my brother', 'Listen in', 'Sleep at work'] },
  { q: 'What ruins a good cup of tea?', e: 'What ruins a good …?', a: ['Cold milk', 'A fly', 'Too much sugar', 'Guests'] },
  { q: 'What do you do in a lift with a stranger?', e: 'What do you do in a … with a stranger?', a: ['Stare at the floor', 'Fake a call', 'Read the buttons', 'Hold my breath'] },
  { q: 'What would you say to yourself at the age of ten?', e: 'What would you say to … at the age of ten?', a: ['Buy coins', 'Study less', 'Keep the hair', 'Run'] },
  { q: 'What is the first thing you save from a fire?', e: 'What is the first thing you save from a …?', a: ['My phone', 'The cat', 'Documents', 'My pillow'] },
  { q: 'What does your phone think about you?', e: 'What does your … think about you?', a: ['Needs help', 'Let me rest', 'Too many tabs', 'Liar'] },
  { q: 'What would you name a boat?', e: 'What would you name a …?', a: ['Sinking feeling', 'Titanic two', 'Rani', 'Floaty'] },
  { q: 'What is the best excuse for being late?', e: 'What is the best excuse for …?', a: ['Traffic', 'Alarm died', 'A cow', 'Family matter'] },
  { q: 'What do you do when the power goes out?', e: 'What do you do when the … goes out?', a: ['Go to the roof', 'Ghost stories', 'Blame the fan', 'Light a candle'] },
  { q: 'What should be free for everybody?', e: 'What should be … for everybody?', a: ['Wifi', 'Tea', 'Metro', 'Therapy'] },
  { q: 'What would you ask a time traveller?', e: 'What would you ask a …?', a: ['Did we win', 'Lottery numbers', 'Is it warm there', 'Take me too'] },
];
export const VAGUE = ['My phone', 'Honestly, nothing', 'Food', 'Ask my mother', 'Sleep', 'Depends on the day'];
// One word that everybody sees except the ghost. Each has things to say about it, for the computer players.
export const SECRETS = [
  { t: 'Food', w: { Maggi: ['Quick', 'Yellow'], Pizza: ['Sharing', 'Box'], Biryani: ['Friday', 'Rice'], Samosa: ['Corner', 'Hot'] } },
  { t: 'Animal', w: { Cat: ['Sofa', 'Attitude'], Cow: ['Road', 'Big'], Monkey: ['Thief', 'Tree'], Parrot: ['Talks', 'Green'] } },
  { t: 'Place', w: { Airport: ['Bags', 'Waiting'], Hospital: ['White', 'Waiting'], School: ['Bell', 'Friends'], Cinema: ['Dark', 'Tickets'] } },
  { t: 'Job', w: { Teacher: ['Loud', 'Holidays'], Police: ['Uniform', 'Night'], Doctor: ['Handwriting', 'Queue'], Driver: ['Road', 'Music'] } },
  { t: 'On your phone', w: { Alarm: ['Morning', 'Annoying'], Camera: ['Smile', 'Memories'], Charger: ['Cable', 'Borrowed'], Torch: ['Bright', 'Night'] } },
  { t: 'At home', w: { Fridge: ['Cold', 'Midnight'], Pillow: ['Soft', 'Bed'], Mirror: ['Face', 'Morning'], Fan: ['Air', 'Noise'] } },
  { t: 'Weather', w: { Rain: ['Wet', 'Tea'], Fog: ['Slow', 'White'], Snow: ['Cold', 'White'], Storm: ['Loud', 'Dark'] } },
  { t: 'Vehicle', w: { Auto: ['Three', 'Bargain'], Train: ['Long', 'Window'], Plane: ['Far', 'Window'], Cycle: ['Childhood', 'Legs'] } },
  { t: 'Drink', w: { Tea: ['Morning', 'Milk'], Coffee: ['Morning', 'Awake'], Lassi: ['Summer', 'Heavy'], Cola: ['Bubbles', 'Cold'] } },
  { t: 'Party', w: { Birthday: ['Cake', 'Age'], Wedding: ['Food', 'Dancing'], Diwali: ['Lights', 'Sweets'], Holi: ['Colours', 'Water'] } },
  { t: 'Game', w: { Cricket: ['Sunday', 'Out'], Football: ['Running', 'Boots'], Chess: ['Quiet', 'Thinking'], Carrom: ['Finger', 'Powder'] } },
  { t: 'Scary', w: { Snake: ['Silent', 'Long'], Spider: ['Corner', 'Legs'], Darkness: ['Night', 'Nothing'], Exam: ['Pen', 'Sweat'] } },
  { t: 'Clothes', w: { Hoodie: ['Winter', 'Pocket'], Saree: ['Long', 'Beautiful'], Socks: ['Pair', 'Smell'], Helmet: ['Safe', 'Hair'] } },
  { t: 'Money', w: { Salary: ['Monthly', 'Gone'], Loan: ['Bank', 'Stress'], Lottery: ['Luck', 'Dream'], Tip: ['Small', 'Waiter'] } },
];
// Everybody taps one person. The more people think the same, the better.
export const SAME = ['Who falls asleep first in the voice chat?', 'Who is always late?', 'Who has the loudest laugh?', 'Who would survive a zombie attack?', 'Who would get lost in their own city?', 'Who spends the most time on the phone?', 'Who would win a cooking show?', 'Who would burn the kitchen?', 'Who tells the best stories?', 'Who forgets birthdays?', 'Who would become famous first?', 'Who says one more game and plays ten?', 'Who would spend all the money in one day?', 'Who is the worst at keeping a secret?', 'Who would cry at a cartoon?', 'Who always says I am coming, and does not come?', 'Who sings when nobody asked?', 'Who gives the best advice?', 'Who would talk their way out of a fine?', 'Who replies after three days?', 'Who would win a staring contest?', 'Who is the most dramatic?', 'Who would be the boss of an office?', 'Who eats the most at a wedding?', 'Who would run first if we saw a real ghost?', 'Who has the best music taste?', 'Who starts every argument?', 'Who would text the wrong group?', 'Who would be the best on a road trip?', 'Who acts innocent but is not?'];
// For the group chat, where there are no pictures to describe. x: what a computer player says about it.
export const PLACES = [['A wedding', 'Loud music and free food'], ['A railway station', 'Everybody has bags'], ['A hospital', 'It smells very clean'], ['A swimming pool', 'You get wet'], ['An exam hall', 'Total silence and fear'], ['A gym', 'Mirrors everywhere'], ['A beach', 'Sand in the shoes'], ['A temple', 'Shoes stay outside'], ['A police station', 'You do not want to go there'], ['A lift', 'Small, and nobody talks'], ['A cinema', 'Dark, and somebody is eating'], ['A petrol pump', 'You stop for two minutes'], ['A barber shop', 'You sit and look at yourself'], ['A zoo', 'Something smells there'], ['An airport', 'You wait for hours'], ['A rooftop', 'Nice wind at night'], ['A hostel room', 'Nobody has cleaned it'], ['A bank', 'Come back after lunch'], ['A school bus', 'Everybody wants the window'], ['A vegetable market', 'You have to bargain'], ['A camping tent', 'Mosquitoes'], ['A traffic jam', 'Nobody moves'], ['A dentist', 'Open your mouth'], ['A haunted house', 'Do not go alone']];

// Very short questions for the guided night. Keep the missing word private.
export const EASY_SAME = [
  'Kaun hamesha late aata hai?', 'Sabse zyada memes kaun bhejta hai?',
  'Kaun sabse zor se hasta hai?', 'Sabse pehle kaun so jaata hai?',
  'Kaun ek aur game bolkar 10 game khelta hai?', 'Kaun sabse achha gaata hai?',
  'Kaun sabse zyada selfie leta hai?', 'Group mein sabse zyada baatein kaun karta hai?',
];
export const EASY_CALLS = [
  { q: 'Thand mein kya chahiye?', e: '… mein kya chahiye?', a: ['Cap', 'Jacket', 'Gloves', 'Sweater'] },
  { q: 'Baarish mein kya le jaoge?', e: '… mein kya le jaoge?', a: ['Chhata', 'Raincoat', 'Boots', 'Plastic bag'] },
  { q: 'School ke bag mein kya hai?', e: '… ke bag mein kya hai?', a: ['Pencil', 'Tiffin', 'Copy', 'Bottle'] },
  { q: 'Birthday par kya milega?', e: '… par kya milega?', a: ['Cake', 'Gift', 'Toffee', 'Balloons'] },
  { q: 'Cricket khelne ke liye kya chahiye?', e: '… khelne ke liye kya chahiye?', a: ['Bat', 'Ball', 'Wicket', 'Team'] },
  { q: 'Pizza par kya daaloge?', e: '… par kya daaloge?', a: ['Cheese', 'Corn', 'Pyaaz', 'Sauce'] },
  { q: 'Chai ke saath kya khaoge?', e: '… ke saath kya khaoge?', a: ['Biscuit', 'Pakode', 'Toast', 'Samosa'] },
  { q: 'Zoo mein kya dikhega?', e: '… mein kya dikhega?', a: ['Sher', 'Bandar', 'Haathi', 'Mor'] },
  { q: 'Holi par kya karoge?', e: '… par kya karoge?', a: ['Rang lagaunga', 'Pichkari', 'Gujiya khaunga', 'Dance'] },
];
