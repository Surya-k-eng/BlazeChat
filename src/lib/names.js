// Reddit-style random usernames: Adjective-Noun-1234
const ADJECTIVES = [
  "Brave", "Swift", "Quiet", "Clever", "Lucky", "Cosmic", "Fuzzy", "Mighty", "Sneaky", "Jolly",
  "Wild", "Calm", "Fierce", "Gentle", "Hidden", "Electric", "Dizzy", "Golden", "Frosty", "Nimble",
  "Rapid", "Sleepy", "Spicy", "Stormy", "Sunny", "Turbo", "Velvet", "Witty", "Zesty", "Lunar",
  "Crimson", "Mellow", "Rowdy", "Silent", "Bouncy", "Chill", "Daring", "Epic", "Glitchy", "Rusty",
];

const NOUNS = [
  "Falcon", "Otter", "Panda", "Tiger", "Comet", "Pixel", "Walrus", "Phoenix", "Badger", "Lynx",
  "Raven", "Turtle", "Dragon", "Koala", "Meteor", "Ninja", "Wizard", "Gecko", "Yeti", "Orca",
  "Cobra", "Moose", "Sparrow", "Bison", "Robot", "Pirate", "Jaguar", "Narwhal", "Hornet", "Llama",
  "Capybara", "Mantis", "Raptor", "Sloth", "Quokka", "Dingo", "Marmot", "Puffin", "Ferret", "Kraken",
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const randomUsername = () =>
  `${pick(ADJECTIVES)}-${pick(NOUNS)}-${Math.floor(1000 + Math.random() * 9000)}`;
