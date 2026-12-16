// Runs on the audio thread. The input is downmixed to mono by the node.
// Outputs stay silent. Transfer a single bounded buffer when the take ends.
class DialogueMic extends AudioWorkletProcessor {
  constructor({processorOptions:{seconds}}) {
    super();
    this.samples = new Float32Array(Math.floor(sampleRate * seconds));
    this.offset = 0;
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
  process(inputs) {
    if (!this.samples) return false;
    const block = inputs[0]?.[0];
    if (!block?.length) return true;
    if (this.offset === 0) this.port.postMessage('started');
    const count = Math.min(block.length, this.samples.length - this.offset);
    this.samples.set(block.subarray(0, count), this.offset);
    this.offset += count;
    if (this.offset === this.samples.length) this.send();
    return !!this.samples;
  }
}

registerProcessor('dialogue-mic', DialogueMic);
