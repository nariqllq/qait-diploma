/** Reads one line from the terminal. A hidden line is not shown; the key stays in memory only. */
export function ask(question: string, hidden = false): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) throw new Error('Run this in a terminal, or set the key in the environment');
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (done: () => void): void => {
      stdin.off('data', onData);
      stdout.write('\n');
      done();
    };
    const onData = (chunk: string): void => {
      for (const c of chunk) {
        if (!hidden && c >= ' ' && c !== '\u007f') stdout.write(c);
        if (c === '\r' || c === '\n') return finish(() => resolve(value.trim()));
        if (c === '\u0003' || c === '\u0004') return finish(() => reject(new Error('Cancelled')));
        if (c === '\u007f' || c === '\b') {
          if (!hidden && value) stdout.write('\b \b');
          value = value.slice(0, -1);
        }
        else if (c >= ' ') value += c;
      }
    };
    stdin.on('data', onData);
  });
}

/** Gives the terminal back. Called once after the last question: pausing between questions loses input. */
export function closeInput(): void {
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  process.stdin.pause();
}
