package nl.myfirstpiano.app

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import nl.myfirstpiano.core.MidiEvent
import nl.myfirstpiano.core.NoteNames

/**
 * Phase 0 test screen: shows which MIDI devices the tablet sees, every key press,
 * and how long each press took from USB to the app.
 */
@Composable
fun ConnectionScreen(midi: MidiConnection) {
    val devices by midi.devices.collectAsState()
    val connected by midi.connectedName.collectAsState()
    val log = remember { mutableStateListOf<LogLine>() }

    LaunchedEffect(midi) {
        midi.events.collect { event ->
            val delayMs = (System.nanoTime() - event.timestampNanos) / 1_000_000.0
            log.add(0, LogLine(event, delayMs))
            while (log.size > 40) log.removeAt(log.lastIndex)
        }
    }

    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (!midi.isSupported) {
            Text(stringResource(R.string.midi_unavailable), style = MaterialTheme.typography.titleMedium)
            return@Column
        }
        Text(
            text = connected?.let { stringResource(R.string.status_connected, it) }
                ?: stringResource(R.string.status_not_connected),
            style = MaterialTheme.typography.titleLarge,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(onClick = { midi.playNote(60) }, enabled = connected != null) {
                Text(stringResource(R.string.send_test_note))
            }
            OutlinedButton(onClick = { midi.testKeyLights() }, enabled = connected != null) {
                Text(stringResource(R.string.test_key_lights))
            }
        }

        Text(stringResource(R.string.key_lights_hint), style = MaterialTheme.typography.bodySmall)

        Text(stringResource(R.string.devices_title), style = MaterialTheme.typography.titleMedium)
        if (devices.isEmpty()) Text(stringResource(R.string.devices_none))
        devices.forEach { info ->
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "${MidiConnection.displayName(info)}  (in: ${info.outputPortCount}, uit: ${info.inputPortCount})",
                    Modifier.weight(1f),
                )
                OutlinedButton(onClick = { midi.connect(info) }) { Text(stringResource(R.string.connect)) }
            }
        }

        HorizontalDivider()
        Text(stringResource(R.string.log_title), style = MaterialTheme.typography.titleMedium)
        Text(stringResource(R.string.latency_note), style = MaterialTheme.typography.bodySmall)
        if (log.isEmpty()) Text(stringResource(R.string.log_hint))
        Spacer(Modifier.height(4.dp))
        LazyColumn(Modifier.fillMaxWidth().weight(1f)) {
            items(log) { line ->
                val text = when (val e = line.event) {
                    is MidiEvent.NoteOn -> stringResource(
                        R.string.log_entry, NoteNames.dutchWithOctave(e.note), e.velocity, line.delayMs,
                    )
                    is MidiEvent.NoteOff -> stringResource(R.string.log_entry_off, NoteNames.dutchWithOctave(e.note))
                }
                Text(text, style = MaterialTheme.typography.bodyLarge)
            }
        }
    }
}

data class LogLine(val event: MidiEvent, val delayMs: Double)
