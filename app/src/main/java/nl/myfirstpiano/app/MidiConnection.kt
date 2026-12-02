package nl.myfirstpiano.app

import android.content.Context
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiInputPort
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import nl.myfirstpiano.core.MidiEvent
import nl.myfirstpiano.core.MidiMessages
import nl.myfirstpiano.core.MidiParser

/**
 * Finds USB MIDI keyboards, connects to the first one, and turns its bytes into note events.
 *
 * Naming is confusing in Android's MIDI API: a device's *output* port is where the
 * keyboard sends key presses to us, and its *input* port is where we send notes
 * (e.g. the accompaniment) to the keyboard.
 */
class MidiConnection(context: Context) {
    private val midiManager: MidiManager? = context.getSystemService(MidiManager::class.java)
    private val handler = Handler(Looper.getMainLooper())

    private var device: MidiDevice? = null
    private var outputPort: MidiOutputPort? = null
    private var inputPort: MidiInputPort? = null
    @Volatile private var parser = MidiParser()

    val isSupported: Boolean get() = midiManager != null

    private val _devices = MutableStateFlow<List<MidiDeviceInfo>>(emptyList())
    val devices: StateFlow<List<MidiDeviceInfo>> = _devices

    private val _connectedName = MutableStateFlow<String?>(null)
    val connectedName: StateFlow<String?> = _connectedName

    private val _events = MutableSharedFlow<MidiEvent>(extraBufferCapacity = 256)
    val events: SharedFlow<MidiEvent> = _events

    private val receiver = object : MidiReceiver() {
        override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
            val parsed = synchronized(this) { parser.parse(msg, offset, count, timestamp) }
            parsed.forEach { _events.tryEmit(it) }
        }
    }

    private val deviceCallback = object : MidiManager.DeviceCallback() {
        override fun onDeviceAdded(info: MidiDeviceInfo) {
            refresh()
            if (device == null && info.outputPortCount > 0) connect(info)
        }

        override fun onDeviceRemoved(info: MidiDeviceInfo) {
            refresh()
            if (device?.info?.id == info.id) disconnect()
        }
    }

    fun start() {
        val manager = midiManager ?: return
        manager.registerDeviceCallback(deviceCallback, handler)
        refresh()
        if (device == null) {
            _devices.value.firstOrNull { it.outputPortCount > 0 }?.let(::connect)
        }
    }

    fun stop() {
        midiManager?.unregisterDeviceCallback(deviceCallback)
        disconnect()
    }

    @Suppress("DEPRECATION") // getDevicesForTransport() needs API 33; we support API 29+.
    private fun refresh() {
        _devices.value = midiManager?.devices?.toList().orEmpty()
    }

    fun connect(info: MidiDeviceInfo) {
        val manager = midiManager ?: return
        disconnect()
        manager.openDevice(info, { opened ->
            if (opened == null) return@openDevice
            device = opened
            parser = MidiParser()
            val ports = info.ports
            ports.firstOrNull { it.type == MidiDeviceInfo.PortInfo.TYPE_OUTPUT }?.let { port ->
                outputPort = opened.openOutputPort(port.portNumber)?.also { it.connect(receiver) }
            }
            ports.firstOrNull { it.type == MidiDeviceInfo.PortInfo.TYPE_INPUT }?.let { port ->
                inputPort = opened.openInputPort(port.portNumber)
            }
            _connectedName.value = displayName(info)
        }, handler)
    }

    fun disconnect() {
        outputPort?.let { port ->
            runCatching { port.disconnect(receiver) }
            runCatching { port.close() }
        }
        runCatching { inputPort?.close() }
        runCatching { device?.close() }
        outputPort = null
        inputPort = null
        litKeys.clear()
        device = null
        _connectedName.value = null
    }

    /** Sends raw MIDI bytes to the keyboard, if it accepts input. */
    fun send(bytes: ByteArray) {
        runCatching { inputPort?.send(bytes, 0, bytes.size) }
    }

    /** Keys currently lit on the keyboard: pitch to 0-based channel. */
    private val litKeys = mutableMapOf<Int, Int>()

    /**
     * Lights exactly these keys on a Casio LK keyboard (pitch to 0-based channel) and
     * turns off the rest. With the keyboard's "MIDI In Navigate" set to "Right hand off",
     * notes on the right-hand channel light the key without sounding.
     */
    fun setKeyLights(wanted: Map<Int, Int>) {
        litKeys.filter { (pitch, ch) -> wanted[pitch] != ch }
            .forEach { (pitch, ch) -> send(MidiMessages.noteOff(pitch, channel = ch)) }
        wanted.filter { (pitch, ch) -> litKeys[pitch] != ch }
            .forEach { (pitch, ch) -> send(MidiMessages.noteOn(pitch, velocity = 64, channel = ch)) }
        litKeys.clear()
        litKeys.putAll(wanted)
    }

    fun clearKeyLights() = setKeyLights(emptyMap())

    /** Plays a short note on the keyboard's own speakers. */
    fun playNote(note: Int, millis: Long = 400, channel: Int = 0, delayMillis: Long = 0) {
        handler.postDelayed({ send(MidiMessages.noteOn(note, channel = channel)) }, delayMillis)
        handler.postDelayed({ send(MidiMessages.noteOff(note, channel = channel)) }, delayMillis + millis)
    }

    /**
     * Lighted-key test for Casio LK keyboards. Casio lights keys for notes on its
     * "navigate" channels: channel 4 = right hand, channel 3 = left hand (0-based 3 and 2).
     * Casio documents this for song files; this checks whether live MIDI lights them too.
     */
    fun testKeyLights() {
        listOf(60, 62, 64, 65, 67).forEachIndexed { i, note ->
            playNote(note, millis = 600, channel = RIGHT_HAND_NAVIGATE_CHANNEL, delayMillis = i * 700L)
        }
        listOf(48, 43).forEachIndexed { i, note ->
            playNote(note, millis = 600, channel = LEFT_HAND_NAVIGATE_CHANNEL, delayMillis = 3600L + i * 700L)
        }
    }

    companion object {
        /** 0-based MIDI channels Casio uses for lesson parts (channel 4 and 3 on the keyboard). */
        const val RIGHT_HAND_NAVIGATE_CHANNEL = 3
        const val LEFT_HAND_NAVIGATE_CHANNEL = 2

        fun displayName(info: MidiDeviceInfo): String {
            val props = info.properties
            return props.getString(MidiDeviceInfo.PROPERTY_NAME)
                ?: props.getString(MidiDeviceInfo.PROPERTY_PRODUCT)
                ?: "MIDI-apparaat"
        }
    }
}
