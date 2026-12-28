// A tiny UCI engine for tests, run as a real child process: node fakeEngine.ts <behaviour> [move,move,...]
import { createInterface } from 'node:readline';

const [behaviour = 'script', script = ''] = process.argv.slice(2);
const moves = script.split(',').filter(Boolean);
const say = (line: string) => process.stdout.write(`${line}\n`);
/** What a search says at depths 1 to 5. Its expected line ends in a move that is not legal. */
const think = () => {
  for (let depth = 1; depth <= 5; depth++) {
    const counts = `nodes ${depth * 1000} nps 50000 time ${depth * 20}`;
    say(`info depth ${depth} seldepth ${depth + 2} score cp ${depth * 10} ${counts} pv ${moves[0] ?? 'e2e4'} a1a1`);
  }
};

if (behaviour === 'exit-at-start') process.exit(3);

createInterface({ input: process.stdin }).on('line', (line) => {
  if (line === 'uci') {
    if (behaviour === 'not-uci') return say('Welcome to my engine!');
    say('id name Fake 1.0');
    say('id author Test Author');
    say('option name Hash type spin default 16 min 1 max 1024');
    say('uciok');
  } else if (line === 'isready') {
    say('readyok');
  } else if (line.startsWith('go')) {
    if (behaviour === 'crash-on-go') process.exit(1);
    if (behaviour === 'hang-on-go') return;
    if (behaviour === 'flood') {
      const junk = 'x'.repeat(64 * 1024);
      const timer = setInterval(() => process.stdout.write(junk), 1);
      timer.ref();
      return;
    }
    if (behaviour === 'think-forever') {
      setInterval(think, 5);
      return;
    }
    if (behaviour === 'think') {
      think();
      setTimeout(() => say(`bestmove ${moves.shift() ?? '(none)'}`), 250);
      return;
    }
    say('info depth 1 score cp 10');
    say(`bestmove ${moves.shift() ?? '(none)'} ponder a7a6`);
  } else if (line === 'env') {
    say(`env ${JSON.stringify(process.env)}`);
  } else if (line === 'quit') {
    process.exit(0);
  }
});
