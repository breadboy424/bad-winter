/* HOME BY TEN :: rig.js : the start of act III. You wake up in the iron frame on the wall of the spare room.
   One bolt on the right cuff is loose in the wall. You rock it out while she isn't looking, put it to use on the other cuff, undo your feet and get down. All of it with her in and out of the room */
(function (root) {
  const G = root.HBT, NO = '(Say nothing)', EAT = '(Eat it)';
  /* ============================================================ WHAT IS SAID. All of it is here and nowhere else.
     h: what she says; a list is one line after another, and a line that starts with "- " is yours. you: what you can say, and then what each of them does.
     Only the words are to be changed: m (her patience, more is worse), to (where she looks or goes next), k (how long for), eat, next, tap, soon, stay are what the game does with them.
     told / not: if you told her about a sister at dinner, or didn't. eaten / not: if you have had any of the soup, or haven't */
  const SAYS = {
    /* she comes in and you are awake */
    wake: ["You're up.", "Don't pull on it, you'll only hurt yourself."],
    /* ---------------------------------------------- the soup */
    pills: { h: 'You put my pills in my glass. It was all at the bottom, I could see it.', you: [["I'm sorry.", { h: "I'd only just opened that bottle.", m: -8, to: 'bowl' }], ["I don't, what pills?", { h: 'You left the packet out.', m: 8, to: 'bowl', k: .8 }], ['How long was I asleep?', { h: "A while. I've cleared the table.", to: 'bowl' }]] },
    nightly: 'I take those every night. You really thought two was gonna do it?',
    soup: { h: "Open your mouth. It's cold if you wait.", you: [[EAT, { h: 'There.', m: -6, eat: 1, to: 'bowl' }], ['What is it?', { h: "It's the chicken. I had to do something with it.", next: 'soup2' }], ["I'm not hungry.", { h: "Now it's all down you. Hold on.", m: 7, to: 'wipe' }]] },
    soup2: { h: 'Come on. Open.', you: [[EAT, { h: "It's not too hot, is it?", m: -6, eat: 1, to: 'bowl' }], ['No. Please.', { h: 'I stood there and made this.', m: 7, to: 'wipe' }]] },
    others: { h: "You can talk, you know. You don't have to just stand there.", you: [['Was somebody else, has anyone else been in here?', { h: "I'm not getting into that now.", next: 'where' }], ['Where did my jacket go?', { h: "It's on the rail. I had to sponge the sleeve.", to: 'rail' }], ['What is this? What is this for?', { h: "It's only so you stay put. Hold on, that's not straight.", to: 'frame' }]] },
    where: { h: '', you: [["It's just, there's all those clothes.", { h: "I keep meaning to sort them out.", to: 'tapes' }], ['Okay. Sorry.', { h: "It's not a nice thing to ask.", to: 'tapes', m: -3 }]] },
    think: { h: "You're miles away.", you: [["My sister's going to be wondering where I am.", { told: 'You said she called.', not: "I didn't know you had a sister.", next: 'sister' }], ["It's nice. The soup.", { eaten: ["There's plenty.", -6], not: ["You haven't had any of it.", 9], to: 'bowl' }], ["Nothing. I'm just tired.", { h: "Well, it's late.", m: 3, to: 'bowl', k: .8 }]] },
    sister: { h: '', you: [["Could you text her? Just so she's not, so she knows.", { h: "What do I put? I'll write it down.", to: 'desk', k: .8 }], ["It doesn't matter. Forget it.", { h: "She'll be in bed by now.", m: -8, to: 'bowl' }]] },
    hurt: { h: 'Is it too tight?', you: [['This one is. The left.', { h: 'Let me see. Keep your arm up.', to: 'left' }], ['The right one, a bit.', { h: 'Let me see.', to: 'right' }], ["No, it's fine.", { h: 'Well, say if it is.', m: -3, to: 'bowl' }]] },
    name: { h: 'I made dessert. It had to go in the bin.', you: [["I'm sorry, Vera.", { h: "It was a lot of work, that's all.", m: -8, to: 'bowl', k: .8 }], ["I'm really tired.", { h: "Finish this and I'll leave you alone.", next: 'soup2' }], [NO, { h: 'Fine.', m: 8, to: 'wipe' }]] },
    more: { h: "There's a bit left.", you: [[EAT, { h: "That's better.", m: -5, eat: 1, to: 'bowl' }], ["I can't. Sorry.", { h: "You'll only want it later.", m: 6, to: 'wipe' }], ['Did you make this just now?', { h: 'When you were asleep. It must have been, what, eleven.', to: 'tapes', k: .8 }]] },
    home: { h: 'You could have stayed for coffee. It was only coffee.', you: [["I've got work in the morning.", { h: "They'll manage without you for a bit.", to: 'bowl' }], ['I just wanted to go home.', { h: 'I know. You kept looking at the door.', m: 5, to: 'wipe', k: 1.1 }], ['What time is it now?', { h: "I don't know. I'll look.", to: 'tapes' }]] },
    /* said into the bowl, not to you */
    facts: ["There's a stain on that tablecloth. I don't know if it'll come out.", "I've got it soaking. You have to use cold water.", "I don't know why I bothered with the good glasses.", "It wants salt. I can't taste anything tonight.", "I was going to do fish. Then I thought, he might not like fish.", "It's getting a skin on it.", "I did the whole flat this morning. I did the windows.", "I've got to be up at seven.", "I've still got all that chicken in the fridge.", "We hadn't even got to the cheese."],
    /* ---------------------------------------------- the dust */
    dust: { h: "What's that on your sleeve?", you: [["I think your camera's stopped.", { h: 'Has it? Oh, for, hang on.', m: -4, to: 'desk' }], ["It's just off the ceiling, I think.", { h: "It can't be. I've only just done in here.", to: 'ceiling', next2: 'flat' }], ['I was trying to get comfortable.', { h: 'Let me look at that.', m: 3, to: 'flat' }]] },
    flat: 'This feels loose.', firm: "No, that's all right.", ran: "That's the tape finished.",
    desk: ['I had this all set up this afternoon.', "Where's the, I just had it.", "That's the last one. I'll have to get more.", "You keep moving about. It's all blurred.", "There. That's going."],
    /* ---------------------------------------------- she goes to wash up */
    wash: { h: "I'm going to do these dishes.", you: [['Could I get some water? Please.', { h: 'Let me do these first.', tap: 1.35 }], ['Thanks for the soup.', { eaten: ["That's all right.", -8], not: ["It's still in the bowl.", 6] }], ['Can you leave the light on?', { h: 'I was going to.', m: -2 }]] },
    knock: { h: 'What are you doing in there?', you: [['Nothing. I was coughing.', { h: "I'll bring you some water.", m: 2, soon: 1 }], ["It's the chain. I just moved.", { h: 'Well, keep still.', m: 5 }], [NO, { h: 'I can hear you, you know.', m: 9 }]] },
    back: { h: 'There was some left in the pan.', you: [[EAT, { h: "That's the last of it.", m: -6, eat: 1 }], ["I'm all right, thanks.", { h: "I've warmed it up now.", m: 5 }]] },
    arm: { h: "You're shaking.", you: [["My arm's gone dead.", { h: "I'll bring a chair in tomorrow.", stay: 1 }], ["It's cold in here.", { h: "There's a blanket somewhere.", stay: 1, to: 'bed' }], [NO, { h: 'You should have eaten more.', m: 5, stay: 2 }]] },
    go: "I've left the tap running.",
    /* ---------------------------------------------- through the wall */
    hole: { h: 'Are you asleep?', you: [['No.', { h: 'Well, try.', m: -2, k: .8 }], [NO, { h: 'Mm.', k: 1.3 }]] },
    see: ['Stand up straight.', 'What are you doing down there?', "That's better."], bed: "I'm just going to do my teeth. Then I'll get that light.",
    /* ---------------------------------------------- when she catches you: the first time, and after that */
    caught: ["Don't do that. You'll break it.", 'I just asked you not to do that.', "I'm tired. Can you stop it, please.", "Right. No. I'm not doing this."], tight: ['I only did that up this afternoon.', 'There. Leave it alone now.', "It won't go any tighter than that."], noise: ['What was that?', 'Can you stop banging?', "There's people downstairs."], bite: "Careful. It's going everywhere.", quiet: "You've gone quiet.", wind: "I'll have to wind it out. I can't be up all night with this.", open: 'How did you get that off?'
  };
  G.RIG_SAYS = SAYS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
