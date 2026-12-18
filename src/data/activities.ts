import type {
  Activity,
  BadgeDefinition,
  BucketItem,
  MemoryEntry,
  MoodOption,
  RankDefinition,
} from '../types/offscreen';
import { QUESTS_BATCH_1 } from './questsBatch1';

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'calm', emoji: '🌿', label: 'Calm' },
  { id: 'energized', emoji: '⚡', label: 'Energized' },
  { id: 'inspired', emoji: '✨', label: 'Inspired' },
  { id: 'connected', emoji: '🤝', label: 'Connected' },
  { id: 'proud', emoji: '🏆', label: 'Proud' },
];

export const FIELD_RANKS: RankDefinition[] = [
  { level: 1, title: 'Pocket-Check Beginner', minXp: 0 },
  { level: 2, title: 'Porch Sitter', minXp: 150 },
  { level: 3, title: 'Sidewalk Wanderer', minXp: 400 },
  { level: 4, title: 'Analog Tinkerer', minXp: 800 },
  { level: 5, title: 'Golden Hour Chaser', minXp: 1400 },
  { level: 6, title: 'Deep Focus Naturalist', minXp: 2200 },
  { level: 7, title: 'Unplugged Explorer', minXp: 3200 },
  { level: 8, title: 'IRL Legend', minXp: 4500 },
];

export const FIELD_STAMPS: BadgeDefinition[] = [
  {
    id: 'first-step',
    name: 'First Step',
    description: 'Complete your very first offline quest',
    accent: 'sage',
  },
  {
    id: 'hourglass',
    name: 'Hourglass',
    description: 'Complete a single session lasting 60+ minutes',
    accent: 'terracotta',
  },
  {
    id: 'ten-hour-club',
    name: '10-Hour Club',
    description: 'Reach 10 total hours unplugged',
    accent: 'sage',
  },
  {
    id: 'twenty-five-hour-club',
    name: '25-Hour Club',
    description: 'Reach 25 total hours unplugged',
    accent: 'terracotta',
  },
  {
    id: 'hat-trick',
    name: 'Hat Trick',
    description: 'Maintain a 3-day unplugged streak',
    accent: 'terracotta',
  },
  {
    id: 'unstoppable-week',
    name: 'Unstoppable Week',
    description: 'Maintain a 7-day unplugged streak',
    accent: 'sage',
  },
  {
    id: 'homebody-artist',
    name: 'Homebody Artist',
    description: 'Complete 5 Creative quests',
    accent: 'terracotta',
  },
  {
    id: 'fresh-air-fan',
    name: 'Fresh Air Fan',
    description: 'Complete 5 Outdoors or Outside quests',
    accent: 'sage',
  },
  {
    id: 'squad-goals',
    name: 'Squad Goals',
    description: 'Complete 5 With Friends or Social quests',
    accent: 'terracotta',
  },
  {
    id: 'cozy-soul',
    name: 'Cozy Soul',
    description: 'Complete 5 Cozy Solo quests',
    accent: 'sage',
  },
  {
    id: 'quest-crafter',
    name: 'Quest Crafter',
    description: 'Add and complete your own custom side quest',
    accent: 'terracotta',
  },
  {
    id: 'bucket-lister',
    name: 'Bucket Lister',
    description: 'Check off 3 items from your IRL Bucket List',
    accent: 'sage',
  },
];

// 90 unique, all-ages, free activities (6 per Where × Vibe combination)
export const BUILT_IN_ACTIVITIES: Activity[] = [
  // ============================================================================
  // AT HOME : CREATIVE (6)
  // ============================================================================
  {
    id: 'act-hc-1',
    title: 'Make a 20-page flipbook animation on sticky notes or scrap paper corners',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-hc-2',
    title: 'Invent a signature drink or snack using only ingredients already in the kitchen',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 30,
  },
  {
    id: 'act-hc-3',
    title: 'Draw a blind contour portrait of someone or a pet without looking down at the paper',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-hc-4',
    title: 'Fold 3 different paper airplane designs and test which flies farthest down the hall',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-hc-5',
    title: 'Create a 4-panel paper zine or comic strip using folded printer paper and a black pen',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-hc-6',
    title: 'Write a real handwritten postcard or letter to a friend or relative to mail later',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 25,
  },

  // ============================================================================
  // AT HOME : COZY SOLO (6)
  // ============================================================================
  {
    id: 'act-hs-1',
    title: 'Listen to a full music album from start to finish with zero distractions or skipping',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-hs-2',
    title: 'Build a cozy floor-pillow nook and read a physical book or comic for 45 minutes',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-hs-3',
    title: 'Do a paper crossword, sudoku, or jigsaw puzzle with a warm drink',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 40,
  },
  {
    id: 'act-hs-4',
    title: 'Build an epic indoor mini-golf hole or bowling lane using books, cups, and a soft ball',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 60,
  },
  {
    id: 'act-hs-5',
    title: 'Sketch your bedroom window view, mug, or favorite sneakers slowly on paper',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 30,
  },
  {
    id: 'act-hs-6',
    title: 'Hand-write three journal pages about a place you want to visit on foot or bike',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 20,
  },

  // ============================================================================
  // AT HOME : ACTIVE (6)
  // ============================================================================
  {
    id: 'act-ha-1',
    title: 'Practice balancing or holding a wall handstand, crow pose, or plank challenge',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 20,
  },
  {
    id: 'act-ha-2',
    title: 'Learn a new footwork step, juggling pattern with 3 rolled-up socks, or pen-spinning trick',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 25,
  },
  {
    id: 'act-ha-3',
    title: 'Set up a living-room trick-shot challenge using a ping pong ball, paper ball, or bottle toss',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 30,
  },
  {
    id: 'act-ha-4',
    title: 'Do a 20-minute full-body stretch and mobility routine on a rug or mat',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 20,
  },
  {
    id: 'act-ha-5',
    title: 'Build the tallest freestanding card tower or domino chain you can without knocking it over',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 35,
  },
  {
    id: 'act-ha-6',
    title: 'Put on four upbeat songs and practice jump rope, shadowboxing, or freestyle dance',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 20,
  },

  // ============================================================================
  // AT HOME : OUTDOORS (6)
  // ============================================================================
  {
    id: 'act-ho-1',
    title: 'Sit on the porch, balcony, or by an open window and sketch five passing clouds or birds',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-ho-2',
    title: 'Plant kitchen herb cuttings or dry fruit seeds in recycled jars on a sunny windowsill or yard',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 30,
  },
  {
    id: 'act-ho-3',
    title: 'Spend 20 minutes in the yard or on the steps looking closely at moss, insects, and bark textures',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-ho-4',
    title: 'Bring a blanket into the yard or balcony and read an entire chapter under natural sunlight',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-ho-5',
    title: 'Trace shadows cast by plants or porch railings on paper every 15 minutes for an hour',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-ho-6',
    title: 'Step outside after dark and count how many stars, planets, or constellations you can name',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },

  // ============================================================================
  // AT HOME : SOCIAL (6)
  // ============================================================================
  {
    id: 'act-hso-1',
    title: 'Cook dinner or build a homemade snack board together with family or housemates',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-hso-2',
    title: 'Call a grandparent, cousin, or faraway friend for a real voice catch-up while sipping tea',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 25,
  },
  {
    id: 'act-hso-3',
    title: 'Teach someone at home a card game, origami fold, or kitchen recipe you know by heart',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 35,
  },
  {
    id: 'act-hso-4',
    title: 'Pull out old family photo albums at the kitchen table and swap stories about the snapshots',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 45,
  },
  {
    id: 'act-hso-5',
    title: 'Host a living-room tea or lemonade tasting with two homemade mix-ins',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 30,
  },
  {
    id: 'act-hso-6',
    title: 'Interview a parent or sibling about their favorite childhood game and write down the rules',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 20,
  },

  // ============================================================================
  // WALK / BIKE : OUTDOORS (6)
  // ============================================================================
  {
    id: 'act-wo-1',
    title: 'Go outside 20 minutes before sunset and watch the sky colors change without taking photos',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 25,
  },
  {
    id: 'act-wo-2',
    title: 'Take a slow walk and find 5 cool architectural details, murals, or gardens you never noticed',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 40,
  },
  {
    id: 'act-wo-3',
    title: 'Sit on grass or a park bench for 15 minutes and identify 5 distinct outdoor sounds',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-wo-4',
    title: 'Go stargazing or cloud-spotting at a nearby open field and sketch what you see',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-wo-5',
    title: 'Collect 5 fallen leaves or seed pods on a walk and press them flat inside a heavy book',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 30,
  },
  {
    id: 'act-wo-6',
    title: 'Walk or bike to a nearby park with a field guide or notebook and spot 5 local bird species',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },

  // ============================================================================
  // WALK / BIKE : ACTIVE (6)
  // ============================================================================
  {
    id: 'act-wa-1',
    title: 'Ride your bike or walk a brand-new route through your neighborhood without headphones',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 40,
  },
  {
    id: 'act-wa-2',
    title: 'Practice dribbling, kicking, or tossing a ball outside at a nearby court or field for 30 minutes',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 30,
  },
  {
    id: 'act-wa-3',
    title: 'Time yourself on a brisk neighborhood loop and try to beat your pace next week',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 25,
  },
  {
    id: 'act-wa-4',
    title: 'Practice skateboard, scooter, or bike slow-balance drills in an empty paved lot or path',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 35,
  },
  {
    id: 'act-wa-5',
    title: 'Go on a 1-hour long exploratory bike ride or walk to the farthest park within reach',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 60,
  },
  {
    id: 'act-wa-6',
    title: 'Do a stair-step and park-bench bodyweight circuit along a neighborhood walking loop',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 25,
  },

  // ============================================================================
  // WALK / BIKE : CREATIVE (6)
  // ============================================================================
  {
    id: 'act-wc-1',
    title: 'Do a color walk: pick one color like terracotta or sage and walk until you spot 12 examples',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 25,
  },
  {
    id: 'act-wc-2',
    title: 'Bring a pocket notebook and sketch three interesting front doors, mailboxes, or street trees',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 40,
  },
  {
    id: 'act-wc-3',
    title: 'Do bark and manhole-cover crayon or pencil rubbings on scrap paper along your block',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 30,
  },
  {
    id: 'act-wc-4',
    title: 'Draw a hand-drawn map of your neighborhood from memory after walking a new loop',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-wc-5',
    title: 'Write a 6-line observational poem on an index card while sitting outside near a trail',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-wc-6',
    title: 'Create a natural mandala on the ground using fallen twigs, pinecones, petals, and pebbles',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 35,
  },

  // ============================================================================
  // WALK / BIKE : COZY SOLO (6)
  // ============================================================================
  {
    id: 'act-ws-1',
    title: 'Walk to a quiet park bench with a paperback and a thermos and read for 45 minutes',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-ws-2',
    title: 'Visit your local public library on foot or bike and pick one wild-card book by cover alone',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-ws-3',
    title: 'Take an unhurried morning stroll with zero destination and notice every porch garden',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 25,
  },
  {
    id: 'act-ws-4',
    title: 'Sit under a shade tree at a nearby park and do a paper crossword or word puzzle',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 35,
  },
  {
    id: 'act-ws-5',
    title: 'Leave a friendly handwritten bookmark note inside a book at a Little Free Library',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 20,
  },
  {
    id: 'act-ws-6',
    title: 'Bike to a quiet lookout or creek bridge at golden hour and just sit for half an hour',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 40,
  },

  // ============================================================================
  // WALK / BIKE : SOCIAL (6)
  // ============================================================================
  {
    id: 'act-wso-1',
    title: 'Walk the neighborhood with a sibling or neighbor and greet every dog you pass',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 25,
  },
  {
    id: 'act-wso-2',
    title: 'Take a walk-and-talk loop with a friend instead of texting each other from home',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 40,
  },
  {
    id: 'act-wso-3',
    title: 'Walk together to check out two different Little Free Libraries and swap picks',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 35,
  },
  {
    id: 'act-wso-4',
    title: 'Take a neighborhood scavenger walk to spot a fire hydrant, a yellow door, and three different dog breeds',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 45,
  },
  {
    id: 'act-wso-5',
    title: 'Bike alongside a friend to a park pavilion to play a travel card game outdoors',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-wso-6',
    title: 'Drop off a handmade card or extra garden herbs at a nearby neighbor’s porch on foot',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 20,
  },

  // ============================================================================
  // WITH FRIENDS : SOCIAL (6)
  // ============================================================================
  {
    id: 'act-fs-1',
    title: 'Play a phone-free round of Mafia, 20 Questions, Charades, or a card and board game',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-fs-2',
    title: 'Do a blindfolded taste-test challenge with random snacks or fruits from the pantry',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 35,
  },
  {
    id: 'act-fs-3',
    title: 'Run a 3-round story chain where each person adds two spoken sentences before passing it on',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 25,
  },
  {
    id: 'act-fs-4',
    title: 'Host a living-room trivia quiz where everyone writes 5 weird questions on index cards',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 45,
  },
  {
    id: 'act-fs-5',
    title: 'Have a backyard or living-room picnic potluck where everyone brings one homemade snack',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 90,
  },
  {
    id: 'act-fs-6',
    title: 'Play two rounds of Telephone Pictionary (sketch-pass-guess) with scrap paper and pencils',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 35,
  },

  // ============================================================================
  // WITH FRIENDS : CREATIVE (6)
  // ============================================================================
  {
    id: 'act-fc-1',
    title: 'Create a giant sidewalk chalk mural or obstacle course outside on the driveway or sidewalk',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-fc-2',
    title: 'Have a speed-drawing contest where everyone gets 2 minutes to draw the exact same object',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 25,
  },
  {
    id: 'act-fc-3',
    title: 'Do a portrait swap: draw each other without looking down at the paper, then reveal together',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-fc-4',
    title: 'Make braided friendship bracelets, keychains, or origami frogs together at the kitchen table',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-fc-5',
    title: 'Build a newspaper-and-tape bridge or marshmallow-spaghetti tower and test how much it holds',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-fc-6',
    title: 'Write and perform a 3-minute kitchen-table radio play with homemade sound effects',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 60,
  },

  // ============================================================================
  // WITH FRIENDS : ACTIVE (6)
  // ============================================================================
  {
    id: 'act-fa-1',
    title: 'Play pickup basketball, soccer passing, frisbee, or four-square at a nearby park or driveway',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 50,
  },
  {
    id: 'act-fa-2',
    title: 'Set up a backyard or park mini-Olympics with bottle-flip, long-jump, and relay sprints',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 45,
  },
  {
    id: 'act-fa-3',
    title: 'Play a lively game of Capture the Flag, Kick the Can, or tag with neighborhood friends',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 60,
  },
  {
    id: 'act-fa-4',
    title: 'Challenge each other to a H-O-R-S-E basketball or soccer crossbar trick-shot round',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 30,
  },
  {
    id: 'act-fa-5',
    title: 'Go on a group neighborhood bike cruise to explore a nearby greenway trail',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 60,
  },
  {
    id: 'act-fa-6',
    title: 'Have a paper-ball wastebasket tournament or indoor sock-putt golf course',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 25,
  },

  // ============================================================================
  // WITH FRIENDS : OUTDOORS (6)
  // ============================================================================
  {
    id: 'act-fo-1',
    title: 'Pack blankets and flashlights for a backyard or park stargazing hangout with phones tucked away',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-fo-2',
    title: 'Run a neighborhood photo-free scavenger hunt using a handwritten checklist of 10 finds',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-fo-3',
    title: 'Watch the sunset from a nearby hill, dock, or open field together while sharing snacks',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 40,
  },
  {
    id: 'act-fo-4',
    title: 'Fly a kite or test-launch folded paper gliders on a breezy afternoon at the park',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 35,
  },
  {
    id: 'act-fo-5',
    title: 'Build a shaded blanket fort or picnic corner outside under trees and play cards',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-fo-6',
    title: 'Take a dusk firefly or owl-listening walk around a quiet park loop together',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 30,
  },

  // ============================================================================
  // WITH FRIENDS : COZY SOLO / PARALLEL QUIET HANGOUT (6)
  // ============================================================================
  {
    id: 'act-fcs-1',
    title: 'Host a 45-minute silent reading party with a friend: tea, blankets, and zero screen time',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-fcs-2',
    title: 'Do side-by-side quiet sketching or origami folding while a vinyl or full album plays',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 40,
  },
  {
    id: 'act-fcs-3',
    title: 'Work quietly together on a big jigsaw puzzle at the table with warm drinks',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 60,
  },
  {
    id: 'act-fcs-4',
    title: 'Trade favorite physical books or graphic novels and spend 30 minutes reading the first chapters',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 35,
  },
  {
    id: 'act-fcs-5',
    title: 'Sit on the porch together quietly watching rain, clouds, or twilight with hot cocoa',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 25,
  },
  {
    id: 'act-fcs-6',
    title: 'Journal or write letters to your future selves side-by-side at a sunny kitchen table',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 30,
  },

  // ============================================================================
  // VERY QUICK (5-10 MIN) QUESTS : 1 PER WHERE × VIBE COMBINATION (15)
  // ============================================================================
  {
    id: 'act-vq-hc',
    title: 'Draw a 60-second doodle of the nearest mug, shoe, or lamp using your non-dominant hand',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 5,
  },
  {
    id: 'act-vq-ho',
    title: 'Step onto a porch, balcony, or open window and watch clouds drift for 5 quiet minutes',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 5,
  },
  {
    id: 'act-vq-hs',
    title: 'Write a quick three-line thank-you or funny sticky note and leave it for someone at home',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-hcs',
    title: 'Brew a cup of tea or pour cold water, sit away from screens, and savor it slowly',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-ha',
    title: 'Do a crisp 7-minute wall-sit, plank, and shoulder-opener reset between tasks',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 8,
  },
  {
    id: 'act-vq-wc',
    title: 'Walk down your block and find 3 interesting textures like bark, brick, or leaves to sketch from memory',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-wo',
    title: 'Take a brisk 10-minute lap around the block just to spot birds, wind, and sky colors',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-ws',
    title: 'Walk to a neighbor’s porch or sidewalk with a friend for a quick catch-up loop',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-wcs',
    title: 'Sit on a park bench or front step for 8 minutes and count 5 distinct neighborhood sounds',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 8,
  },
  {
    id: 'act-vq-wa',
    title: 'Sprint or fast-walk to the end of your street and back twice to wake up your legs',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 8,
  },
  {
    id: 'act-vq-fc',
    title: 'Play a 5-minute Exquisite Corpse folding drawing game on one strip of scrap paper',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 8,
  },
  {
    id: 'act-vq-fo',
    title: 'Step outside together for a 10-minute sunset check and pick the best cloud shape',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-fs',
    title: 'Play two rapid rounds of Rock-Paper-Scissors tournament or thumb wrestling',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 5,
  },
  {
    id: 'act-vq-fcs',
    title: 'Share a quiet 10-minute snack break around the kitchen table with phones in another room',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 10,
  },
  {
    id: 'act-vq-fa',
    title: 'See how many consecutive passes you can keep a paper ball or hacky sack off the floor',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 10,
  },

  // ============================================================================
  // CURATED EXPANSION PACK : 100 EXTRA ALL-AGES, FREE, ZERO-SCREEN QUESTS
  // ============================================================================
  // At Home : Creative (7)
  {
    id: 'act-2-1',
    title: 'Design a personal heraldry crest or stamp on paper that symbolizes three things you love',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-2-2',
    title: 'Make a miniature diorama or tiny cozy room inside an empty shoebox or cereal box using paper scraps',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-2-3',
    title: 'Fold an origami jumping frog or flapping crane from square scrap paper and test how it moves',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 10,
  },
  {
    id: 'act-2-4',
    title: 'Create a torn-paper collage postcard from old magazines or junk mail without using scissors',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 30,
  },
  {
    id: 'act-2-5',
    title: 'Write a 1-page mystery story where the very last sentence completely flips who the hero was',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 60,
  },
  {
    id: 'act-2-6',
    title: 'Invent a brand-new tabletop game using 20 index cards, coins as tokens, and a coin flip',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 25,
  },
  {
    id: 'act-2-7',
    title: 'Draw the exact contents of your desk or backpack from an overhead bird’s-eye view in ink',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 15,
  },

  // At Home : Cozy Solo (7)
  {
    id: 'act-2-8',
    title: 'Steep a mug of tea or warm cider, wrap up in a blanket, and watch steam or sunlight drift across the room',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 10,
  },
  {
    id: 'act-2-9',
    title: 'Read an entire short story, graphic novel chapter, or poetry collection by a single reading lamp',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 35,
  },
  {
    id: 'act-2-10',
    title: 'Write down 10 tiny sensory details you remember from your favorite day of the past year on paper',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 25,
  },
  {
    id: 'act-2-11',
    title: 'Build a couch or floor blanket fort with cushions, read inside it, and declare it a phone-free zone',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 60,
  },
  {
    id: 'act-2-12',
    title: 'Close your eyes and listen to a favorite instrumental track twice, tracking a different instrument each time',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 20,
  },
  {
    id: 'act-2-13',
    title: 'Hand-copy your favorite song lyrics, poem, or quote into a notebook in your neatest lettering',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 40,
  },
  {
    id: 'act-2-14',
    title: 'Try the spoon-on-nose balance challenge: see if you can balance a metal teaspoon on the tip of your nose for 30 seconds',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 8,
  },

  // At Home : Active (7)
  {
    id: 'act-2-15',
    title: 'Learn to juggle two rolled-up socks cleanly with one hand before trying a three-sock cascade',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 15,
  },
  {
    id: 'act-2-16',
    title: 'Balance a broomstick or wooden spoon upright on your open palm and walk across the room without dropping it',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 10,
  },
  {
    id: 'act-2-17',
    title: 'Put on five upbeat songs in the living room and invent one signature footwork move per song',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 30,
  },
  {
    id: 'act-2-18',
    title: 'Practice a smooth deck-of-cards riffle shuffle and waterfall bridge until you land five clean shuffles in a row',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 20,
  },
  {
    id: 'act-2-19',
    title: 'Build a living-room floor-is-lava obstacle path using pillows and tape and run three clean laps',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 45,
  },
  {
    id: 'act-2-20',
    title: 'Complete a crisp 8-minute plank, wall-sit, and deep hip-and-shoulder stretch sequence',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 8,
  },
  {
    id: 'act-2-21',
    title: 'Learn three classic coin or rubber-band sleight-of-hand vanishes in front of a mirror',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 25,
  },

  // At Home : Outdoors (6)
  {
    id: 'act-2-22',
    title: 'Do a backyard pebble-target challenge: set up an empty mug on the grass and try to toss three pebbles into it from 10 feet away',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },
  {
    id: 'act-2-23',
    title: 'Keep a 30-minute tally chart of every bird, squirrel, or pollinator visiting your yard or window view',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 30,
  },
  {
    id: 'act-2-24',
    title: 'Paint abstract patterns on scrap cardboard outdoors using plain mud, grass stains, or crushed berries',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-2-25',
    title: 'Watch how the breeze ripples across treetops, tall grass, or porch leaves for 20 silent minutes',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-2-26',
    title: 'Spread a blanket outside at dusk with a warm drink and watch the first ten evening stars blink on',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-2-27',
    title: 'Water thirsty porch pots or garden herbs and inspect the undersides of leaves for tiny insects',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 15,
  },

  // At Home : Social (7)
  {
    id: 'act-2-28',
    title: 'Hold a friendly kitchen-table snack battle using three surprise pantry ingredients picked at random',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 45,
  },
  {
    id: 'act-2-29',
    title: 'Make a silent collaborative drawing where you take 30-second turns adding to one shared page',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 20,
  },
  {
    id: 'act-2-30',
    title: 'Swap "two truths and a wild fib" stories from the week at the table and try to spot each other’s bluffs',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 30,
  },
  {
    id: 'act-2-31',
    title: 'Cook homemade flatbread, tacos, or pancake art together with everyone running one kitchen station',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-2-32',
    title: 'Play a lightning 10-minute card round of Spit, War, or Snap across the kitchen counter',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 10,
  },
  {
    id: 'act-2-33',
    title: 'Teach someone at home five words in another language or the manual finger-spelling alphabet',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 25,
  },
  {
    id: 'act-2-34',
    title: 'Do a living-room show-and-tell where everyone shares the strangest keepsake on their shelf and its backstory',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 35,
  },

  // Walk / Bike : Outdoors (7)
  {
    id: 'act-2-35',
    title: 'Go on a coin-flip walk: toss a coin at every corner (heads left, tails right) and explore where it leads',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-2-36',
    title: 'Walk to a nearby creek, pond, or park fountain to skip flat stones or watch water ripples',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-2-37',
    title: 'Step outside right after rain or at dawn and hunt for dewy spiderwebs along fences and hedges',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },
  {
    id: 'act-2-38',
    title: 'Walk or bike to the highest hilltop or lookout point near you and watch the light shift at golden hour',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-2-39',
    title: 'Pick one tree, fern, or wildflower patch on a trail and study its tiny patterns like a field naturalist',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 30,
  },
  {
    id: 'act-2-40',
    title: 'Walk your usual neighborhood loop in reverse and spot five details you never notice walking the normal way',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 25,
  },
  {
    id: 'act-2-41',
    title: 'Sit quietly beneath the largest tree in a nearby park and count how many shades of green you can spot',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 15,
  },

  // Walk / Bike : Active (7)
  {
    id: 'act-2-42',
    title: 'Practice slow-speed bike figure-eights and tight balance turns along a quiet paved park path',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 30,
  },
  {
    id: 'act-2-43',
    title: 'Power-walk or jog up the steepest nearby hill or set of public stairs three times with steady breaths',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 10,
  },
  {
    id: 'act-2-44',
    title: 'Link three nearby parks in one walking or biking loop and stop for 15 squats or step-ups at each',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 45,
  },
  {
    id: 'act-2-45',
    title: 'Walk to a grassy park field and practice barefoot turf strides, hops, and single-leg balance holds',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 20,
  },
  {
    id: 'act-2-46',
    title: 'Take an "end-of-the-trail" bike ride or brisk hike, follow a local greenway until it ends, then head back',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 60,
  },
  {
    id: 'act-2-47',
    title: 'Walk to a park handball or tennis rebound wall and keep a steady solo bounce rally going',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 25,
  },
  {
    id: 'act-2-48',
    title: 'Alternate 60 seconds of brisk walking with 60 seconds of light jogging around the neighborhood perimeter',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 15,
  },

  // Walk / Bike : Creative (7)
  {
    id: 'act-2-49',
    title: 'Walk the block spotting hidden alphabet letters in tree branches, fence shadows, and stone cracks from A to M',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 25,
  },
  {
    id: 'act-2-50',
    title: 'Carry three colored pencils to a park bench and sketch the jagged skyline of rooftops and treetops',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-2-51',
    title: 'Stroll the block inventing whimsical backstories for three crooked trees, garden statues, or painted mailboxes',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 10,
  },
  {
    id: 'act-2-52',
    title: 'Stack a tiny balanced pebble cairn or twig sculpture beside a trail for the next passerby to discover',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 30,
  },
  {
    id: 'act-2-53',
    title: 'Illustrate a hand-drawn neighborhood treasure map marking secret footbridges, shady benches, and berry bushes',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 60,
  },
  {
    id: 'act-2-54',
    title: 'Sit on a sunny bench and write a vivid postcard describing the exact breeze, smells, and birdsong around you',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-2-55',
    title: 'Go on a tactile texture walk: find five distinct outdoor surfaces like velvety leaf, ridged bark, moss, warm stone, and smooth reed',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 15,
  },

  // Walk / Bike : Cozy Solo (6)
  {
    id: 'act-2-56',
    title: 'Stroll to a peaceful public garden or plaza bench with a pocket notebook and list five curiosities you want to explore',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 35,
  },
  {
    id: 'act-2-57',
    title: 'Take a 10-minute aimless twilight wander before dinner with your phone tucked away at home',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 10,
  },
  {
    id: 'act-2-58',
    title: 'Bike or walk to a quiet creek bridge or hill with a paperback book and a warm thermos',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 60,
  },
  {
    id: 'act-2-59',
    title: 'Sit in morning shade on a park bench and peel and eat a piece of fresh fruit slowly without rushing',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 20,
  },
  {
    id: 'act-2-60',
    title: 'Walk to your public library, pick a totally random shelf like astronomy or knot-tying, and read in an armchair',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-2-61',
    title: 'Walk out at dusk right as porch lights glow on and spot the very first evening star or planet overhead',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 25,
  },

  // Walk / Bike : Social (6)
  {
    id: 'act-2-62',
    title: 'Invite a friend on a phone-free neighborhood Little Free Library and community-garden safari on foot',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 40,
  },
  {
    id: 'act-2-63',
    title: 'Walk over to a neighbor’s or nearby friend’s doorstep to drop off extra fruit, fresh herbs, or a hello chat',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 15,
  },
  {
    id: 'act-2-64',
    title: 'Take a golden-hour bike cruise with friends along a greenway trail, stopping at a lookout bench to swap stories',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-2-65',
    title: 'Walk a family dog or neighbor’s pup together down a quiet tree-lined street you rarely explore',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 25,
  },
  {
    id: 'act-2-66',
    title: 'Take a thermos-tea walk with a friend where you trade inventive "would you rather" questions the whole loop',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 30,
  },
  {
    id: 'act-2-67',
    title: 'Race a sibling or neighbor in a fast 10-minute brisk-walk challenge to a neighborhood landmark and back',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 10,
  },

  // With Friends : Social (7)
  {
    id: 'act-2-68',
    title: 'Play "Plot-Twist Story Circle" where every time someone claps, the speaker must invent a sudden twist',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 45,
  },
  {
    id: 'act-2-69',
    title: 'Play a paper-and-pen guessing game where one clue-giver invents wild opposite scales like "cold soup to lava"',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 20,
  },
  {
    id: 'act-2-70',
    title: 'Host a living-room "Improv Pitch Night" where everyone gives a dramatic 3-minute speech on a made-up invention',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-2-71',
    title: 'Run a rapid 10-minute humming-only "Name That Tune" duel around the kitchen table',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 10,
  },
  {
    id: 'act-2-72',
    title: 'Play three chaotic rounds of Fishbowl using folded scrap-paper clues: describe, act out, then one-word hints',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 30,
  },
  {
    id: 'act-2-73',
    title: 'Host a friendly tabletop card or board-game tournament complete with hand-drawn paper champion ribbons',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 90,
  },
  {
    id: 'act-2-74',
    title: 'Sit in a circle sharing everyone’s funniest childhood misconception over bowls of popcorn',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 25,
  },

  // With Friends : Creative (7)
  {
    id: 'act-2-75',
    title: 'Run a 12-panel comic relay where each friend draws one funny panel and passes the page',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-2-76',
    title: 'Play the Blind Drawing challenge: take turns drawing a mystery object on paper while keeping your eyes shut while friends guess',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 20,
  },
  {
    id: 'act-2-77',
    title: 'Hold an index-card and tape tower-building duel and test whose structure survives a gentle breeze',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 60,
  },
  {
    id: 'act-2-78',
    title: 'Draw random squiggles on each other’s pages and take 5 minutes to turn them into quirky characters',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 10,
  },
  {
    id: 'act-2-79',
    title: 'Invent and perform a silent 2-minute pantomime skit in pairs while the group guesses the storyline',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 35,
  },
  {
    id: 'act-2-80',
    title: 'Decorate smooth garden pebbles together to leave hidden along neighborhood park paths for others to spot',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 30,
  },
  {
    id: 'act-2-81',
    title: 'Fold experimental paper gliders together and award paper ribbons for longest glide and wildest loop-de-loop',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 25,
  },

  // With Friends : Active (7)
  {
    id: 'act-2-82',
    title: 'Play "Keepy-Uppy" with a balloon or soft beach ball across the room or lawn and chase 100 unbroken touches',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 30,
  },
  {
    id: 'act-2-83',
    title: 'Organize an all-ages frisbee, passing, or backyard badminton rally on open park grass',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 45,
  },
  {
    id: 'act-2-84',
    title: 'Try a synchronized jump-rope or double-Dutch session together on a quiet sidewalk or park court',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 15,
  },
  {
    id: 'act-2-85',
    title: 'Invent a 9-hole park "frisbee golf" course aiming at specific trees, benches, and light poles',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 60,
  },
  {
    id: 'act-2-86',
    title: 'Play fast rounds of Knockout basketball or soccer crossbar accuracy shots at a neighborhood court',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 20,
  },
  {
    id: 'act-2-87',
    title: 'Hold a playful 10-minute backyard balance-on-one-foot freeze contest or crab-walk relay',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 10,
  },
  {
    id: 'act-2-88',
    title: 'Play classic four-square or wall-ball together with a bouncy ball at a local park court',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 35,
  },

  // With Friends : Outdoors (6)
  {
    id: 'act-2-89',
    title: 'Spread a picnic blanket at golden hour with a deck of cards while phones stay zipped inside backpacks',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-2-90',
    title: 'Search a sunny clover patch for four-leaf clovers or gather smooth skipping stones by a creek',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-2-91',
    title: 'Plan and walk a "hidden staircases and footbridges" expedition to discover corners of town you’ve never walked',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-2-92',
    title: 'Lie back on park grass with friends for 10 minutes calling out the funniest creatures hiding in passing clouds',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },
  {
    id: 'act-2-93',
    title: 'Play dusk hide-and-seek or Sardines in a big backyard or wooded park clearing before dark',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 30,
  },
  {
    id: 'act-2-94',
    title: 'Sketch a quick paper clue map to a park picnic spot and lead friends there without checking a digital map',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 25,
  },

  // With Friends : Cozy Solo (parallel quiet hangout, 6)
  {
    id: 'act-2-95',
    title: 'Host a sunlit porch sketching or coloring-book hour together with iced tea and gentle vinyl music',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },
  {
    id: 'act-2-96',
    title: 'Brew a shared pot of herbal tea and quietly free-write in notebooks for 20 minutes before sharing one favorite line',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 20,
  },
  {
    id: 'act-2-97',
    title: 'Bring paperbacks to a grassy meadow or living-room rug for a peaceful 1-hour Silent Book Club',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 60,
  },
  {
    id: 'act-2-98',
    title: 'Sit quietly side-by-side on the front steps for 10 minutes watching twilight settle across the street',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 10,
  },
  {
    id: 'act-2-99',
    title: 'Play the 20-Coin Table Slide game: flick coins across the table trying to stop them as close to the far edge as possible without falling',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 30,
  },
  {
    id: 'act-2-100',
    title: 'Pass around physical magazines, field guides, or zines on a backyard blanket in the afternoon breeze',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 35,
  },

  // ============================================================================
  // CURATED BONUS PACK : 45 MORE ALL-AGES, FREE, ZERO-SCREEN QUESTS (250 TOTAL)
  // ============================================================================
  // At Home : Creative (3)
  {
    id: 'act-3-1',
    title: 'Fold a tiny 8-page pocket booklet from one sheet of printer paper and fill it with micro-sketches',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 25,
  },
  {
    id: 'act-3-2',
    title: 'Paint or color an entire landscape using only three markers, crayons, or watercolors',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 40,
  },
  {
    id: 'act-3-3',
    title: 'Invent five ridiculous brand logos on scrap paper using only geometric shapes',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 10,
  },

  // At Home : Cozy Solo (3)
  {
    id: 'act-3-4',
    title: 'Make a cup of warm spiced milk or herbal tea and read a magazine or book by natural window light',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 30,
  },
  {
    id: 'act-3-5',
    title: 'Listen to the sound of rain, a fan, or distant birds with eyes closed for 15 unhurried minutes',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 15,
  },
  {
    id: 'act-3-6',
    title: 'Re-read an old favorite childhood picture book or comic and notice illustrations you missed before',
    where: 'At Home',
    vibe: 'Cozy Solo',
    durationMinutes: 45,
  },

  // At Home : Active (3)
  {
    id: 'act-3-7',
    title: 'Practice standing balance holds, like tree pose and eyes-closed single-leg balance, to sharpen focus',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 15,
  },
  {
    id: 'act-3-8',
    title: 'Invent an indoor mini-golf hole down the hallway using a wooden spoon, rolled socks, and a tipped mug',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 25,
  },
  {
    id: 'act-3-9',
    title: 'Do a snappy 10-minute jump-twist, shadow-tennis, and shoulder-roll energy reset',
    where: 'At Home',
    vibe: 'Active',
    durationMinutes: 10,
  },

  // At Home : Outdoors (3)
  {
    id: 'act-3-10',
    title: 'Sit on a porch step or open sill with a sketchbook and draw the silhouettes of nearby roofs and branches',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 20,
  },
  {
    id: 'act-3-11',
    title: 'Set a clear glass bowl of water outside in sunlight and trace the shimmering light ripples on paper',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 35,
  },
  {
    id: 'act-3-12',
    title: 'Step outside in daylight for 10 quiet minutes just to feel fresh breeze on your face before screens',
    where: 'At Home',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },

  // At Home : Social (3)
  {
    id: 'act-3-13',
    title: 'Play "20 Questions" aloud at the kitchen table where one person picks a mystery object while everyone narrows it down',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 30,
  },
  {
    id: 'act-3-14',
    title: 'Bake simple three-ingredient peanut-butter or banana-oat cookies together from pantry staples',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 45,
  },
  {
    id: 'act-3-15',
    title: 'Deal a quick kitchen-counter game of Go Fish, Crazy Eights, or Slapjack',
    where: 'At Home',
    vibe: 'Social',
    durationMinutes: 15,
  },

  // Outside : Outdoors (3)
  {
    id: 'act-3-16',
    title: 'Walk to a park pond or footbridge and watch turtles, ducks, or minnows go about their afternoon',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 35,
  },
  {
    id: 'act-3-17',
    title: 'Pack a thermos for an unhurried trail ramble checking which sides of tree trunks grow the thickest moss',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 60,
  },
  {
    id: 'act-3-18',
    title: 'Step outside to look straight up through leafy canopies and watch sunlight flicker in the wind',
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 10,
  },

  // Outside : Active (3)
  {
    id: 'act-3-19',
    title: 'Bike or jog to the nearest open hill, climb up twice, and coast down catching your breath',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 25,
  },
  {
    id: 'act-3-20',
    title: 'Play solo soccer wall-kicks or tennis wall-rallies against a neighborhood park backboard',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 40,
  },
  {
    id: 'act-3-21',
    title: 'Do a brisk 10-minute power-walk loop swinging your arms with zero phone peeks',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 10,
  },

  // Outside : Creative (3)
  {
    id: 'act-3-22',
    title: 'Collect five fallen petals, grass blades, and seed pods on a walk to arrange a tiny trailside pattern',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 30,
  },
  {
    id: 'act-3-23',
    title: 'Sit outside on a park bench and sketch three interesting shoes, hats, or dogs passing by',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 45,
  },
  {
    id: 'act-3-24',
    title: 'Pick a vivid word like "copper" or "amber" and walk until you find five natural objects that match it',
    where: 'Outside',
    vibe: 'Creative',
    durationMinutes: 15,
  },

  // Outside : Cozy Solo (3)
  {
    id: 'act-3-25',
    title: 'Bring a folded jacket or cushion to a sunlit park lawn and read a paperback leaning against a tree trunk',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 40,
  },
  {
    id: 'act-3-26',
    title: 'Sit on a quiet wooden bench after lunch and jot down three small good things from your week on an index card',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 20,
  },
  {
    id: 'act-3-27',
    title: 'Walk slowly down a tree-shaded street listening only to footsteps and distant wind chimes',
    where: 'Outside',
    vibe: 'Cozy Solo',
    durationMinutes: 10,
  },

  // Outside : Social (3)
  {
    id: 'act-3-28',
    title: 'Walk with a friend to spot the weirdest or coolest front-yard sculpture, garden gnome, or mural in three blocks',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 35,
  },
  {
    id: 'act-3-29',
    title: 'Meet a neighbor or friend on the corner for an unplugged bench chat over cold water or iced tea',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 20,
  },
  {
    id: 'act-3-30',
    title: 'Take a sunset neighborhood walk-and-talk loop where phones stay tucked in pockets the whole mile',
    where: 'Outside',
    vibe: 'Social',
    durationMinutes: 60,
  },

  // With Friends : Social (3)
  {
    id: 'act-3-31',
    title: 'Play "Contact" or rapid word-association rounds aloud on the couch or porch',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 30,
  },
  {
    id: 'act-3-32',
    title: 'Host a homemade popcorn-bar night with quirky spice mixes like cinnamon sugar, garlic herb, or chili lime',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 60,
  },
  {
    id: 'act-3-33',
    title: 'Do a lightning round of "Would You Rather" where everyone must defend their choice in 20 seconds',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 15,
  },

  // With Friends : Creative (3)
  {
    id: 'act-3-34',
    title: 'Tear shapes out of colored scrap paper together to build goofy monster portraits without drawing a single line',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 35,
  },
  {
    id: 'act-3-35',
    title: 'Invent a 60-second commercial jingle and tabletop prop pitch for an absurd household item like a fork',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 25,
  },
  {
    id: 'act-3-36',
    title: 'Fold quick paper fortune tellers (cootie catchers) filled with funny mini-dares and compliments',
    where: 'With Friends',
    vibe: 'Creative',
    durationMinutes: 10,
  },

  // With Friends : Active (3)
  {
    id: 'act-3-37',
    title: 'Set up a living-room or lawn bowling lane using empty plastic bottles and a rolled sock or tennis ball',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 40,
  },
  {
    id: 'act-3-38',
    title: 'Play "Mirror Freeze" where one leader moves in slow motion while everyone copies until a surprise freeze',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 20,
  },
  {
    id: 'act-3-39',
    title: 'Organize a neighborhood round-robin ping-pong, sidewalk chalk hopscotch, or backyard badminton ladder',
    where: 'With Friends',
    vibe: 'Active',
    durationMinutes: 60,
  },

  // With Friends : Outdoors (3)
  {
    id: 'act-3-40',
    title: 'Bring magnifying glasses or pocket notebooks to a park meadow for a friendly backyard bug-and-bloom survey',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 45,
  },
  {
    id: 'act-3-41',
    title: 'Watch twilight bats or swallows swoop over an open park field together from a picnic blanket',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 25,
  },
  {
    id: 'act-3-42',
    title: 'Hold a backyard paper-glider distance and accuracy contest aiming into an open hoop or laundry basket',
    where: 'With Friends',
    vibe: 'Outdoors',
    durationMinutes: 15,
  },

  // With Friends : Cozy Solo (3)
  {
    id: 'act-3-43',
    title: 'Sit side-by-side on porch chairs doing paper word searches, crosswords, or logic puzzles over lemonade',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 40,
  },
  {
    id: 'act-3-44',
    title: 'Share a quiet sketch-and-sip session outdoors where everyone draws the same tree from their own angle',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 25,
  },
  {
    id: 'act-3-45',
    title: 'Host a tabletop paper airplane Olympics: compete in farthest distance, sharpest loop-de-loop, and closest landing to a coaster target',
    where: 'With Friends',
    vibe: 'Cozy Solo',
    durationMinutes: 60,
  },
  ...QUESTS_BATCH_1,
];

function daysAgoIso(daysAgo: number, hour = 17): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

export const DEMO_INITIAL_MEMORIES: MemoryEntry[] = [
  {
    id: 'mem-demo-1',
    activityTitle:
      'Ride your bike or walk a brand-new route through your neighborhood without headphones',
    where: 'Outside',
    vibe: 'Active',
    durationMinutes: 35,
    mood: 'calm',
    note: 'Found a hidden community fig tree two blocks over and heard woodpeckers I always tuned out with earbuds.',
    completedAt: daysAgoIso(0, 17),
  },
  {
    id: 'mem-demo-2',
    activityTitle:
      'Invent a signature drink or snack using only ingredients already in the kitchen',
    where: 'At Home',
    vibe: 'Creative',
    durationMinutes: 50,
    mood: 'proud',
    note: 'Made crispy garlic flatbread and rosemary oil from pantry leftovers. The kitchen smelled amazing.',
    completedAt: daysAgoIso(1, 18),
  },
  {
    id: 'mem-demo-3',
    activityTitle:
      'Play a phone-free round of Mafia, 20 Questions, Charades, or a card and board game',
    where: 'With Friends',
    vibe: 'Social',
    durationMinutes: 65,
    mood: 'connected',
    note: 'Three intense rounds of rummy on the living room rug. Nobody checked a single notification for over an hour.',
    completedAt: daysAgoIso(2, 19),
  },
];

export const DEMO_INITIAL_BUCKET_LIST: BucketItem[] = [
  {
    id: 'buck-1',
    title: 'Learn to shuffle a deck of cards with a clean one-handed cut',
    category: 'Skill to Learn',
    completed: false,
    createdAt: daysAgoIso(5, 12),
  },
  {
    id: 'buck-2',
    title: 'Finish reading "The Earthsea Quartet" on the porch before sunset',
    category: 'Book & Media',
    completed: false,
    createdAt: daysAgoIso(4, 14),
  },
  {
    id: 'buck-3',
    title: 'Bike to the creek trail bridge and sketch the water reflections',
    category: 'Neighborhood',
    completed: false,
    createdAt: daysAgoIso(3, 16),
  },
  {
    id: 'buck-4',
    title: 'Organize an afternoon backyard paper-airplane distance contest',
    category: 'Hangout',
    completed: true,
    createdAt: daysAgoIso(6, 10),
    completedAt: daysAgoIso(2, 15),
  },
];
