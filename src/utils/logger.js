function stamp() {
  return new Date().toISOString();
}

function write(level, message, error) {
  const line = `[${stamp()}] ${level.padEnd(5)} ${message}`;
  if (error) {
    const detail = error instanceof Error ? error.stack || error.message : String(error);
    console.error(`${line}\n${detail}`);
    return;
  }
  if (level === 'ERROR' || level === 'WARN') {
    console.error(line);
    return;
  }
  console.log(line);
}

module.exports = {
  info(message) {
    write('INFO', message);
  },
  warn(message, error) {
    write('WARN', message, error);
  },
  error(message, error) {
    write('ERROR', message, error);
  },
};
