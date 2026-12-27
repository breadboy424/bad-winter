/* HOME BY TEN :: rig.js : the start of act III. You wake up in the iron frame on the wall of the spare room.
   One bolt on the right cuff is loose in the wall. You rock it out while she isn't looking, put it to use on the other cuff, undo your feet and get down. All of it with her in and out of the room */
(function (root) {
  const G = root.HBT, NO = '(Say nothing)';
  /* what is said. h: hers. you: what you can say back, and what each of them does: h what she answers, m what it does to her patience (more is worse), to where she looks or goes after it and k how long for, eat, next another exchange first */
  const SAYS = {
    wake: ["You're awake. Good.", "Don't pull on it. You'll hurt your arm."],
    /* ---------------------------------------------- the soup */
    pills: { h: 'You put my pills in my wine.', you: [['Yes.', { h: 'Thank you for telling me.', m: -8, to: 'bowl' }], ['No.', { h: 'I counted them. There are nine gone.', m: 8, to: 'bowl', k: .8 }], ['How long was I asleep?', { h: "Two hours. I've done the plates.", to: 'bowl' }]] },
    nightly: 'I take two of those every night. They don\'t do much now.',
    soup: { h: "Open your mouth. It's only soup.", you: [['Eat it.', { h: 'Good.', m: -6, eat: 1, to: 'bowl' }], ["What's in it?", { h: 'Leeks and potato. Some salt.', next: 'soup2' }], ['No.', { h: "It's gone on your shirt.", m: 7, to: 'wipe' }]] },
    soup2: { h: 'Open your mouth.', you: [['Eat it.', { h: 'Good.', m: -6, eat: 1, to: 'bowl' }], ['No.', { h: 'I made it for you.', m: 7, to: 'wipe' }]] },
    others: { h: 'You can talk. I like it when people talk.', you: [['Who else was here?', { h: 'Martin. Then Dennis. Then Ruth. Callum was in June.', next: 'where' }], ["Where's my jacket?", { h: "On the rail. It's next to Callum's.", to: 'rail' }], ['What is this thing?', { h: 'I had it made. It came in two pieces.', to: 'frame' }]] },
    where: { h: '', you: [['Where are they?', { h: "They didn't leave.", to: 'tapes' }], ['How long did they stay?', { h: 'Martin was nine days. Callum was two.', to: 'tapes', m: -3 }]] },
    think: { h: 'What are you thinking about?', you: [['My sister. She waits up for me.', { h: "What's her name?", next: 'sister' }], ['The soup. I like it.', { eaten: ["There's more.", -6], not: ["You haven't had any.", 9], to: 'bowl' }], ['Nothing.', { h: 'You must be thinking about something.', m: 3, to: 'bowl', k: .8 }]] },
    sister: { h: '', you: [['Anna.', { h: "You can write to Anna. I'll find a pen.", to: 'desk', k: .8 }], ["I haven't got a sister.", { h: "I know. I looked in your phone.", m: -8, to: 'bowl' }]] },
    hurt: { h: 'Does it hurt?', you: [['My left arm does.', { h: "I'll look at it.", to: 'left' }], ['My right arm does.', { h: "I'll look at it.", to: 'right' }], ['No.', { h: "Good. It isn't meant to.", m: -3, to: 'bowl' }]] },
    name: { h: "You haven't said my name since you woke up.", you: [['Vera.', { h: 'Yes.', m: -8, to: 'bowl', k: .8 }], ["I'm tired, Vera.", { h: 'Then finish this and you can sleep.', next: 'soup2' }], [NO, { h: 'All right.', m: 8, to: 'wipe' }]] },
    more: { h: 'One more.', you: [['Eat it.', { h: 'Good.', m: -5, eat: 1, to: 'bowl' }], ['No.', { h: "I'll leave the bowl out, then.", m: 6, to: 'wipe' }], ['Did they eat it?', { h: 'Dennis did. He asked for bread with it.', to: 'tapes', k: .8 }]] },
    home: { h: 'What did you have to be home for?', you: [['Work in the morning.', { h: "I've rung them. I said you had flu.", to: 'bowl' }], ['Nothing. I wanted to leave.', { h: 'You could have said that at dinner.', m: 5, to: 'wipe', k: 1.1 }], ['What time is it?', { h: "I'll look.", to: 'tapes' }]] },
    /* said into the bowl, not to you */
    facts: ["Martin took pictures of his food. Then he let it go cold.", "Dennis had a bad knee. I put a cushion behind it.", "Ruth asked me to open the window, so I did.", "Callum's suit wasn't his. He wanted me to post it back.", 'Martin said he would pay me. He had eleven pounds on him.', 'Ruth was tidy. She folded the towels.', 'Dennis could sleep standing up. I have it on tape.', 'Callum phoned his mother before dinner. He told her the address wrong.', 'I film the dinners first. Then I film this.', "I don't like doing this on a weekday."],
    /* ---------------------------------------------- the dust */
    dust: { h: "There's dust on your sleeve.", you: [['Your tape has stopped.', { h: 'So it has.', m: -4, to: 'desk' }], ['It came off the ceiling.', { h: 'I had the ceiling painted in March.', to: 'ceiling', next2: 'flat' }], ['I was trying to stand up straight.', { h: 'Let me see that.', m: 3, to: 'flat' }]] },
    flat: 'Is this loose?', firm: "No. It's all right.", ran: 'The tape has run out.',
    desk: ['This is the third tape.', 'I put the date on them. And the name.', 'I watch them again on Sundays.', 'You talk more than Ruth did.', "There. It's recording."],
    /* ---------------------------------------------- she goes to wash up */
    wash: { h: "I'm going to wash up.", you: [['Can I have some water?', { h: 'When I come back.', tap: 1.35 }], ['Thank you for the soup.', { eaten: ["You're welcome.", -8], not: ["You didn't eat it.", 6] }], ['Leave the light on.', { h: 'I always leave it on.', m: -2 }]] },
    knock: { h: 'What was that?', you: [['I coughed.', { h: "I'll bring you some water.", m: 2, soon: 1 }], ['It was the chain.', { h: 'Then stand still.', m: 5 }], [NO, { h: 'I heard something.', m: 9 }]] },
    back: { h: 'There was some left in the pan.', you: [['Eat it.', { h: 'Good. That was the last of it.', m: -6, eat: 1 }], ["I'm not hungry.", { h: 'You will be tomorrow.', m: 5 }]] },
    arm: { h: 'Your arm is shaking.', you: [["I'm tired.", { h: "You can sit down on Thursday.", stay: 1 }], ["It's cold in here.", { h: "I'll get you the blanket.", stay: 1, to: 'bed' }], [NO, { h: 'It was the same with Martin.', m: 5, stay: 2 }]] },
    go: "I've left the tap running.",
    /* ---------------------------------------------- through the wall */
    hole: { h: 'Are you asleep?', you: [['No.', { h: 'Shut your eyes, then.', m: -2, k: .8 }], [NO, { h: 'Good.', k: 1.3 }]] },
    see: ['Stand up straight.', 'I can see you from here.', "That's better."], bed: "I'm going to brush my teeth. Then I'll come and say goodnight.",
    /* ---------------------------------------------- what she says when she catches you, and how much of it she has left */
    caught: ["Don't do that. I'll have to tighten it.", "I asked you not to do that.", "I've asked you twice.", "That's enough now."], tight: ['There. That was loose.', "It's tight now.", "It won't move now."], noise: ['What was that noise?', 'Stop that noise.', 'I can hear you doing it.'], bite: 'You nearly had the bowl over.', quiet: "You've gone quiet.", wind: "I'm going to wind it out now.", open: "Your hand is out."
  };
  G.RIG_SAYS = SAYS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
