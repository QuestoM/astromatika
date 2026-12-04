/* Astromatika's in-memory interface to unmodified Flite 2.2 and its US Kal voice. */
#include "flite.h"

cst_voice *register_cmu_us_kal(const char *voxdir);
static cst_voice *voice;
static cst_wave *wave;
static char input[321]; /* 80 UTF-16 code units fit within 320 UTF-8 bytes. */

char *speech_input(void) { return input; }

void release_speech(void) {
    if (wave) delete_wave(wave);
    wave = NULL;
}

const short *render_speech(void) {
    release_speech();
    if (!voice) {
        flite_init();
        voice = register_cmu_us_kal(NULL);
    }
    if (!voice) return NULL;
    wave = flite_text_to_wave(input, voice);
    return wave && wave->num_channels == 1 ? wave->samples : NULL;
}

int speech_sample_count(void) { return wave ? wave->num_samples : 0; }
int speech_sample_rate(void) { return wave ? wave->sample_rate : 0; }
