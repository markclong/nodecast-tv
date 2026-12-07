// Preserve audio stream order: -map 0:a maps every input audio track.
function parseAudioCodecs(value) {
    if (value === undefined || value === '') return [];
    if (typeof value !== 'string') throw new Error('audioCodecs must be a comma-separated string');
    const codecs = value.split(',').map(codec => codec.trim().toLowerCase());
    if (codecs.length > 16 || codecs.some(codec => !/^[a-z0-9][a-z0-9_.-]{0,31}$/.test(codec))) {
        throw new Error('audioCodecs contains invalid codec names');
    }
    return codecs;
}

// Audio is always re-encoded to AAC-LC. With -movflags empty_moov the MP4 header is
// written before aac_adtstoasc has produced the AudioSpecificConfig, so a stream copy
// leaves the esds box without one (ffprobe reports profile -1). Chrome guesses the
// config; Firefox plays video with no sound, and HE-AAC feeds decode as noise. The AAC
// encoder sets its config up front. Stereo AAC is cheap, and this also makes MP3/AC3/
// EAC3 tracks playable. Codec hints are still validated by parseAudioCodecs.
function audioFilterArgs(codecs) {
    return ['-c:a', 'aac', '-b:a', '192k'];
}

module.exports = { parseAudioCodecs, audioFilterArgs };
