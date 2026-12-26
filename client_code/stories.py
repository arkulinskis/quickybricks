"""Cube story time: 36 tiny stories, one written for every place and every happening (no filled-in templates).

    PLACES / EVENTS          the pictures for tap 2 and tap 3
    story(place, event)      {"title", "beats": [{"text", "acts"}]}; {A} = the child's cube, {B} = the friend

A story has four short parts. `acts` tells the 3D scene (QBP.story in theme/assets/qb-more.js) what to show: words like
A.hop or P.rise (P = the thing the story is about); ">" waits a moment. Every story must also make sense with the sound
off and nobody reading: the acts show what the words say.

Rules for new stories: for ages 3 to 6, nobody gets hurt, lost for good, laughed at or scared; small problem, kind idea,
cosy ending. No "he" or "she" for the cubes: use the names. Nothing is stored or sent anywhere.
"""

PLACES = [
    {"key": "garden", "emoji": "🌷", "name": "The garden"},
    {"key": "beach", "emoji": "🏖️", "name": "The beach"},
    {"key": "moon", "emoji": "🚀", "name": "The moon"},
    {"key": "kitchen", "emoji": "🍳", "name": "The kitchen"},
    {"key": "snow", "emoji": "⛄", "name": "The snowy hill"},
    {"key": "bed", "emoji": "🛏️", "name": "The bedroom"},
]
EVENTS = [
    {"key": "hiccups", "emoji": "🫧", "name": "Hiccups!"},
    {"key": "cloud", "emoji": "☁️", "name": "A little cloud"},
    {"key": "tower", "emoji": "🧱", "name": "A tall tower"},
    {"key": "pancake", "emoji": "🥞", "name": "Pancakes"},
    {"key": "hide", "emoji": "🙈", "name": "Hide and seek"},
    {"key": "balloon", "emoji": "🎈", "name": "A red balloon"},
]

_S = {
    # ------------------------------------------------------------------------------------------------ garden
    ("garden", "hiccups"): ("The hiccup that shook the garden", [
        ("{A} was smelling the flowers when... HIC! A petal fell off.", "A.look > A.hic B.wow"),
        ("HIC! HIC! Every hiccup made {A} jump a little higher.", "A.hic > A.hic B.laugh"),
        ("\"Hop with me,\" said {B}. So they hopped, and hopped, and hopped.", "A.hop B.hop > A.hop B.hop > A.hop B.hop"),
        ("The hiccups got tired and went away. And then {B} went... HIC!", "A.happy > B.hic A.laugh > B.laugh"),
    ]),
    ("garden", "cloud"): ("A drink for the flowers", [
        ("A very small cloud floated into the garden. It looked a bit shy.", "P.show P.low > A.wow B.look"),
        ("\"Hello up there!\" said {A}. The cloud turned pink and hid behind {B}.", "A.wave > P.drift B.laugh"),
        ("\"The flowers are thirsty,\" said {B}. \"Can you help?\"", "B.nod > P.rise A.look"),
        ("Drip, drop, drip! The flowers drank it all up, and the little cloud felt very big.", "P.rain P.grow A.happy B.happy > A.hop B.hop"),
    ]),
    ("garden", "tower"): ("As tall as a sunflower", [
        ("\"I want to be as tall as a sunflower,\" said {A}. So they started to build.", "A.stretch > P.show P.add"),
        ("One block. Two blocks. Three blocks! {B} held the bottom very, very still.", "P.add > P.add B.close"),
        ("A ladybird landed on the top. Wobble, wobble... tumble!", "P.wobble A.wow > P.fall B.wow"),
        ("They laughed and built it again. This time it had a seat for the ladybird.", "A.laugh B.laugh > P.add P.add A.hop > P.add B.hop"),
    ]),
    ("garden", "pancake"): ("Breakfast on the grass", [
        ("{A} carried a pancake into the garden, slowly, slowly, on a plate.", "P.show A.close"),
        ("\"Is it a hat?\" asked {B}. \"No,\" said {A}, \"it is lunch!\"", "B.look > A.laugh B.laugh"),
        ("They threw it up in the air to see if it could fly. It could, a little.", "P.flip A.up B.up > P.flip"),
        ("Then they shared it. Half for {A}, half for {B}, and one crumb for an ant.", "A.eat P.shrink B.eat > A.happy B.happy P.gone"),
    ]),
    ("garden", "hide"): ("The giggling bush", [
        ("{B} counted: one, two, three! And {A} ran to hide.", "B.sleepy > P.show A.hide"),
        ("{B} looked up at the clouds. No {A}. {B} looked under a flower. No {A}.", "B.up > B.nod > B.think"),
        ("Then the bush began to giggle. Bushes do not giggle, do they?", "P.shake > P.shake B.wow"),
        ("\"Found you!\" said {B}. \"My giggle found me first,\" said {A}.", "A.back A.jump > B.laugh A.laugh"),
    ]),
    ("garden", "balloon"): ("The balloon that wanted a friend", [
        ("A red balloon came over the fence, all on its own.", "P.show P.drift > A.wow B.wow"),
        ("{A} held the string. The balloon pulled up. {A} pulled down.", "A.close P.rise > A.stretch P.low > P.rise"),
        ("{B} held the string too. Now everybody bounced, up and down, up and down.", "B.close > A.hop B.hop P.rise > A.hop B.hop P.low"),
        ("They tied it to the garden gate, so it could say hello to everyone who came by.", "P.low A.happy > P.drift A.wave B.wave"),
    ]),
    # ------------------------------------------------------------------------------------------------ beach
    ("beach", "hiccups"): ("Hiccups in the sand", [
        ("{A} made a neat little sandcastle. Then... HIC! Sand everywhere.", "A.nod > A.hic A.wow"),
        ("\"Drink some water?\" said {B}. HIC! Now the water was everywhere too.", "B.nod > A.hic B.laugh"),
        ("\"Listen to the waves,\" said {B}. Whoosh... whoosh... They both breathed slowly.", "B.sleepy A.sleepy > A.breathe B.breathe"),
        ("Whoosh went the sea, and it took the hiccup away with it.", "A.look > A.happy B.happy > A.hop"),
    ]),
    ("beach", "cloud"): ("Shade for sale", [
        ("It was so hot on the beach that {A} went a bit flat.", "A.flat B.flat"),
        ("Then a little cloud stopped right above them. \"Ahhh,\" said {B}.", "P.show P.low > B.happy A.happy"),
        ("When they rolled left, the cloud went left. When they rolled right, the cloud went right.", "A.wiggle B.wiggle P.drift > A.wiggle B.wiggle P.drift"),
        ("\"Thank you, cloud,\" said {A}, and gave it a shell. It wore the shell like a hat.", "A.wave > P.shake B.laugh > A.love P.grow"),
    ]),
    ("beach", "tower"): ("The castle with one big room", [
        ("\"Let's build a castle for the crabs,\" said {A}.", "A.hop > P.show P.add"),
        ("They stacked and stacked. A crab came to look, sideways.", "P.add > P.add B.look"),
        ("A wave came too! Splash. The castle sat down with a bump.", "P.wobble > P.fall A.wow B.wow"),
        ("\"Now it has one big room,\" said {B}. The crab moved in and waved a claw.", "B.nod A.laugh > A.wave B.wave"),
    ]),
    ("beach", "pancake"): ("The sun on a plate", [
        ("{B} found something round and yellow. \"Look, the sun fell down!\"", "P.show B.wow"),
        ("{A} looked up. The sun was still there. It smiled.", "A.up > A.laugh"),
        ("\"Then this must be a pancake,\" said {B}, and gave it a little toss.", "B.nod > P.flip A.up B.up"),
        ("They ate it with sandy smiles, and it tasted like summer.", "A.eat B.eat P.shrink > P.gone A.happy B.happy"),
    ]),
    ("beach", "hide"): ("Under the towel", [
        ("\"You will never find me!\" said {A}, and hid behind the beach bag.", "A.hop > P.show A.hide"),
        ("{B} walked past the bag. {B} walked past the bag again.", "B.wiggle > B.think"),
        ("\"Brrr,\" said the bag, \"it is a bit wet back here.\"", "P.shake B.wow"),
        ("Out came {A}, with a tiny crab on top. They had both been hiding!", "A.back A.jump > B.laugh A.laugh"),
    ]),
    ("beach", "balloon"): ("A boat with a balloon", [
        ("The wind brought a red balloon across the sea.", "P.show P.drift > A.up B.up"),
        ("\"It has come a long way,\" said {A}. \"It must be sleepy.\"", "P.low A.look > A.yawn"),
        ("So they sang it a sea song. La, la, whoosh. La, la, whoosh.", "A.sing B.sing > A.wiggle B.wiggle"),
        ("The balloon had a good rest. Then it flew home to tell the fish about them.", "P.rise > P.rise A.wave B.wave"),
    ]),
    # ------------------------------------------------------------------------------------------------ moon
    ("moon", "hiccups"): ("Slow hiccups", [
        ("On the moon everything is slow. Even hiccups. Hiiiiic...", "A.float > A.hic"),
        ("...and {A} floated up, and up, and gently down again.", "A.float B.up > A.land"),
        ("\"That looks fun,\" said {B}. \"Can I have one too?\"", "B.nod > B.hop A.laugh"),
        ("They hiccuped all the way round the moon and back in time for supper.", "A.hic B.float > B.hic A.float > A.land B.land A.happy B.happy"),
    ]),
    ("moon", "cloud"): ("A cloud with no sky", [
        ("There are no clouds on the moon. So who was this?", "P.show P.low A.wow B.wow"),
        ("\"I took a wrong turn,\" said the little cloud. \"Is this Tuesday?\"", "P.shake > A.laugh B.laugh"),
        ("{A} pointed at the big blue Earth. \"Your sky is over there.\"", "A.look A.wave > P.rise"),
        ("They gave the cloud a push, and it sailed home, waving a wispy hand.", "A.puff B.puff P.rise > P.rise A.wave B.wave"),
    ]),
    ("moon", "tower"): ("Nearly touching the stars", [
        ("\"With a tower,\" said {A}, \"we could tickle a star.\"", "A.up > P.show P.add"),
        ("Up it went. The blocks were as light as feathers up there.", "P.add > P.add B.up"),
        ("{A} stretched as high as a cube can stretch. Tickle, tickle!", "A.stretch > A.stretch B.wow"),
        ("The star giggled so much that it twinkled. If you look tonight, it might still be giggling.", "A.star B.star > A.love B.love"),
    ]),
    ("moon", "pancake"): ("The pancake that stayed up", [
        ("{A} made a pancake on the moon and gave it a big flip.", "P.show A.nod > P.flip"),
        ("They waited. And waited. It did not come down.", "P.rise A.up B.up > A.think B.think"),
        ("\"Now we have two moons,\" said {B}.", "B.laugh > A.laugh"),
        ("At last it floated down, just as they got hungry. What a clever pancake.", "P.low > A.eat B.eat P.shrink > P.gone A.happy B.happy"),
    ]),
    ("moon", "hide"): ("Quiet footprints", [
        ("{A} hid behind a moon rock and stayed as quiet as space.", "P.show A.hide > B.think"),
        ("But on the moon, your footprints tell on you. Pat, pat, pat, all the way to the rock.", "B.nod B.look > B.wiggle"),
        ("{B} followed them on tiptoe. Pat, pat, pat.", "B.close > B.hop"),
        ("\"Boo,\" whispered {B}, very softly. \"Moo,\" said {A}. And they fell over laughing.", "A.back > A.laugh B.laugh > A.wiggle B.wiggle"),
    ]),
    ("moon", "balloon"): ("The highest balloon", [
        ("How far can a balloon fly? This one flew all the way to the moon.", "P.show P.low A.wow B.wow"),
        ("It was a bit cold, so {B} gave it a hug.", "B.close B.love > P.shake"),
        ("There was a note on the string. \"Hello, whoever you are!\"", "A.look > A.wow A.hop"),
        ("They drew two happy cubes on the back and sent it down again.", "A.nod B.nod > P.drift A.wave B.wave"),
    ]),
    # ------------------------------------------------------------------------------------------------ kitchen
    ("kitchen", "hiccups"): ("Hic goes the flour", [
        ("{A} was mixing a cake. Stir, stir, stir... HIC! Poof went the flour.", "A.wiggle > A.hic A.puff"),
        ("Now {A} was white all over, like a snow cube.", "A.wow B.laugh"),
        ("{B} made a silly face to chase the hiccups away. Then a sillier one!", "B.silly > B.silly A.laugh"),
        ("The hiccups left, and the cake came out with a bump on top. That was the best bit.", "A.happy > A.eat B.eat > A.love B.love"),
    ]),
    ("kitchen", "cloud"): ("Steam", [
        ("A little cloud came out of the soup pot.", "P.show P.rise A.wow"),
        ("\"Are you soup?\" asked {A}. The cloud was not sure.", "A.look > P.shake B.laugh"),
        ("{B} opened the window. \"There is a lot of sky out there, if you want it.\"", "B.nod B.wave > P.drift"),
        ("The cloud gave each of them a warm little kiss and went out to look.", "P.low A.love B.love > P.rise A.wave B.wave"),
    ]),
    ("kitchen", "tower"): ("The tidy tower", [
        ("There were cups all over the kitchen. \"Let's put them in one pile,\" said {B}.", "B.nod > P.show P.add"),
        ("Big one first. Then the middle one. Then the small one.", "P.add > P.add A.nod"),
        ("The pile leaned left. The cubes leaned right. Nobody breathed.", "P.wobble A.flat B.flat > A.wow B.wow"),
        ("It stayed! {A} and {B} did a tiny, quiet dance.", "A.wiggle B.wiggle > A.happy B.happy A.spin"),
    ]),
    ("kitchen", "pancake"): ("One pancake for two", [
        ("Sizzle! {A} made a pancake, and it was a very big one.", "P.show > P.grow A.wow"),
        ("\"One, two, three, FLIP!\" said {B}. Up it went.", "B.hop > P.flip A.up B.up"),
        ("Where did it go? They looked left. They looked right.", "P.gone A.think B.think > A.wiggle B.wiggle"),
        ("It was on top of {A}, like a floppy hat! So they ate the hat.", "P.hat A.laugh B.laugh > A.eat B.eat P.shrink > P.gone A.happy B.happy"),
    ]),
    ("kitchen", "hide"): ("The box of biscuits", [
        ("{A} hid behind the biscuit box. It was a very good hiding place.", "P.show A.hide"),
        ("{B} looked for {A}. But first, {B} looked for a biscuit.", "B.think > B.look B.eat"),
        ("Crunch, went {B}. Crunch, went the box. Crunch?", "P.shake B.wow > P.shake"),
        ("\"Two crunches!\" said {B}, and there was {A}, all covered in crumbs.", "A.back A.eat > B.laugh A.laugh"),
    ]),
    ("kitchen", "balloon"): ("A balloon for no reason", [
        ("There was a balloon in the kitchen. It was nobody's birthday.", "P.show P.low A.wow B.think"),
        ("\"Then it can be everybody's birthday,\" said {A}.", "A.hop > A.happy B.wow"),
        ("They sang to the spoon. They sang to the teapot. They sang to each other.", "A.sing B.sing > A.sing B.sing P.drift"),
        ("And they all went to bed one day older, even the spoon.", "A.yawn > B.yawn P.low > A.love B.love"),
    ]),
    # ------------------------------------------------------------------------------------------------ snow
    ("snow", "hiccups"): ("Warm feet", [
        ("Brrr-HIC! {A} had the hiccups and cold corners too.", "A.wiggle > A.hic"),
        ("\"Cold feet make hiccups,\" said {B}. \"Everybody knows that.\"", "B.nod A.wow"),
        ("So they stood close together, side by side, until they were warm as toast.", "A.close B.close > A.love B.love"),
        ("No more hiccups. They stayed close anyway, because it was nice.", "A.calm B.calm > A.breathe B.breathe"),
    ]),
    ("snow", "cloud"): ("The first snowflake", [
        ("A small grey cloud sat on the hill. \"I can't do it,\" it said.", "P.show P.low > A.look B.look"),
        ("\"Can't do what?\" asked {A}. \"Snow,\" said the cloud. \"I only do drips.\"", "A.nod > P.shake"),
        ("\"Try one,\" said {B}. \"Just one very small one.\"", "B.nod > A.up B.up"),
        ("Out came one perfect snowflake. Then two. Then so many that they all cheered!", "P.snow > P.snow P.grow A.hop B.hop > A.happy B.happy"),
    ]),
    ("snow", "tower"): ("Snow neighbours", [
        ("{A} rolled a snowball. {B} rolled a bigger one.", "A.wiggle > B.wiggle P.show P.add"),
        ("They put one on top of the other, and then one more for the head.", "P.add > P.add A.hop"),
        ("\"It looks like you,\" said {B}. \"No, it looks like you!\" said {A}.", "B.laugh > A.laugh"),
        ("It looked like both of them. So they gave it both their names.", "A.love B.love > A.wave B.wave"),
    ]),
    ("snow", "pancake"): ("The pancake sledge", [
        ("{A} brought a pancake to the snowy hill, to keep warm.", "P.show A.close > A.calm"),
        ("Oops! It slipped. Down the hill it went, wheeee!", "P.drift A.wow B.wow > P.flip"),
        ("\"It is a sledge!\" said {B}. And down they went too.", "B.hop > A.hop B.hop > A.wiggle B.wiggle"),
        ("At the bottom they ate the sledge. You can't do that with a wooden one.", "A.eat B.eat P.shrink > P.gone A.laugh B.laugh"),
    ]),
    ("snow", "hide"): ("White on white", [
        ("{A} hid behind a big snowball. Only the top of {A} peeked out.", "P.show A.hide > B.think"),
        ("{B} looked and looked. Snow, snow, snow, and one small sneeze.", "B.up > P.shake B.wow"),
        ("\"Bless you, snowball,\" said {B} politely.", "B.nod > P.shake"),
        ("\"Thank you,\" said the snowball. Then it laughed so much that {A} fell out.", "A.back A.jump > A.laugh B.laugh"),
    ]),
    ("snow", "balloon"): ("A red dot in the snow", [
        ("Everything was white. Then {A} saw one small red dot, far away.", "A.up > P.show P.drift"),
        ("It got bigger, and bigger, and it was a balloon!", "P.grow A.wow B.wow > P.low"),
        ("They tied it to the top of the hill, so nobody would get lost.", "A.close B.close > P.rise"),
        ("That evening everybody on the hill found the way home, one by one.", "A.wave B.wave > A.yawn B.yawn > A.love B.love"),
    ]),
    # ------------------------------------------------------------------------------------------------ bedroom
    ("bed", "hiccups"): ("Bedtime bumps", [
        ("Everyone was in bed. It was quiet. Then... HIC! The blanket jumped.", "A.sleepy B.sleepy > A.hic B.wow"),
        ("\"Shh,\" said {B}. \"Hic,\" said {A}. \"Shh.\" \"Hic.\" \"Shh.\" \"Hic.\"", "B.nod > A.hic > B.nod > A.hic"),
        ("They started to laugh, and then they could not stop.", "A.laugh B.laugh > A.wiggle B.wiggle"),
        ("When they were done laughing, the hiccup was already asleep.", "A.yawn > B.yawn > A.sleep B.sleep"),
    ]),
    ("bed", "cloud"): ("The softest pillow", [
        ("A little cloud looked in at the window. It had nowhere to sleep.", "P.show P.drift > A.look B.look"),
        ("\"You can sleep here,\" said {A}, and made some room.", "A.nod A.wave > P.low"),
        ("It was the softest pillow that {B} had ever met.", "B.close B.calm > B.happy"),
        ("Three sleepyheads, one bed. Goodnight, {A}. Goodnight, {B}. Goodnight, cloud.", "A.yawn > B.yawn > A.sleep B.sleep"),
    ]),
    ("bed", "tower"): ("A tower of pillows", [
        ("One pillow is for sleeping. Two pillows are for building.", "A.think > P.show P.add P.add"),
        ("Three pillows! Four pillows! {A} climbed up to say goodnight to the lamp.", "P.add > P.add A.stretch B.up"),
        ("The tower went soft in the middle, and slowly... slowly... flop.", "P.wobble > P.fall A.wow"),
        ("It was the best bed ever. They did not even need to move.", "A.calm B.calm > A.sleep B.sleep"),
    ]),
    ("bed", "pancake"): ("A dream of pancakes", [
        ("{A} was asleep, and dreamed of a pancake as big as the bed.", "A.sleep > P.show P.grow P.grow"),
        ("In the dream it was warm, and you could use it as a blanket.", "P.hat > A.calm"),
        ("\"Can I come in?\" asked {B}, in the dream. There was room for two.", "B.close B.nod > A.love B.love"),
        ("In the morning the pancake was gone. But {B} was still smiling.", "P.gone A.wow > B.happy A.laugh"),
    ]),
    ("bed", "hide"): ("The bump behind the toy box", [
        ("\"It is bedtime, {A}!\" But where was {A}?", "P.show A.hide > B.think"),
        ("{B} looked in the bed. {B} looked in a slipper.", "B.nod > B.up"),
        ("Then a very small yawn came from behind the toy box.", "P.shake > B.wow"),
        ("{B} put a blanket on the yawn. \"Found you,\" whispered {B}. \"Goodnight.\"", "A.back A.yawn > B.love A.love > A.sleep B.calm"),
    ]),
    ("bed", "balloon"): ("The balloon night light", [
        ("{A} did not want the balloon to be alone in the dark.", "P.show P.low A.look"),
        ("So {B} tied it to the bed, right next to the moon in the window.", "B.nod > P.rise A.up B.up"),
        ("Every time they breathed out, the balloon nodded. Yes. Yes. Yes.", "A.breathe B.breathe P.shake > A.breathe B.breathe P.shake"),
        ("\"Is everybody cosy?\" Yes. Yes. Yes.", "P.shake A.yawn > B.yawn > A.sleep B.sleep"),
    ]),
}


def story(place, event):
    title, beats = _S.get((place, event)) or _S[("garden", "cloud")]
    return {"title": title, "beats": [{"text": t, "acts": a} for t, a in beats]}


def told(place, event, a, b):
    """The story with the two names in it."""
    s = story(place, event)
    return {"title": s["title"], "place": place, "event": event,
            "beats": [{"text": x["text"].replace("{A}", a).replace("{B}", b), "acts": x["acts"]} for x in s["beats"]]}
