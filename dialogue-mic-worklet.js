// Runs on the audio thread. The input is downmixed to mono by the node.
// Outputs stay silent. Transfer a single bounded buffer when the take ends.
class DialogueMic extends AudioWorkletProcessor {
  constructor({processorOptions:{seconds, autoStop}}) {
    super();
    this.samples = new Float32Array(Math.floor(sampleRate * seconds));
    this.offset = 0;
    this.autoStop = autoStop;
    this.window = Math.round(sampleRate * .02);
    this.measured = this.voiced = this.frames = this.pause = 0;
    this.noise = .001;
    this.port.onmessage = ({data}) => {
      if (data === 'finish') this.send();
      if (data === 'cancel') {
        this.samples?.fill(0);
        this.samples = null;
      }
    };
  }
  send() {
    if (!this.samples) return;
    this.port.postMessage(this.samples.subarray(0, this.offset), [this.samples.buffer]);
    this.samples = null;
  }
  // Measure 20 ms of mono PCM at a time. Short knocks, the initial wait and
  // the gaps between words must not end a beginner's turn.
  finished() {
    while (this.offset - this.measured >= this.window) {
      let sum = 0, squares = 0;
      const end = this.measured + this.window;
      while (this.measured < end) {
        const x = this.samples[this.measured++];
        sum += x;
        squares += x*x;
      }
      const rms = Math.sqrt(Math.max(0, squares / this.window - (sum / this.window) ** 2));
      if (++this.frames % 3 === 0) this.port.postMessage(Math.min(1, Math.sqrt(10*rms)));
      if (rms > Math.max(.002, 3*this.noise)) {
        this.voiced++;
        this.pause = 0;
      } else {
        this.noise += (rms - this.noise)*.06;
        this.pause++;
        if (this.voiced >= 6 && this.pause >= 52) return true;
        if (this.voiced < 6 && this.pause > 6) this.voiced = 0;
      }
    }
    return false;
  }
  process(inputs) {
    if (!this.samples) return false;
    const block = inputs[0]?.[0];
    if (!block?.length) return true;
    if (this.offset === 0) this.port.postMessage('started');
    const count = Math.min(block.length, this.samples.length - this.offset);
    this.samples.set(block.subarray(0, count), this.offset);
    this.offset += count;
    if (this.offset === this.samples.length || (this.autoStop && this.finished())) this.send();
    return !!this.samples;
  }
}

registerProcessor('dialogue-mic', DialogueMic);
