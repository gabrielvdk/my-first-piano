package nl.myfirstpiano.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import nl.myfirstpiano.core.Song

class MainActivity : ComponentActivity() {
    private lateinit var midi: MidiConnection

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        midi = MidiConnection(applicationContext)
        val song = Song.fromJson(assets.open("songs/ode-an-die-freude.json").bufferedReader().use { it.readText() })

        setContent {
            MaterialTheme {
                var tab by rememberSaveable { mutableIntStateOf(0) }
                Scaffold(
                    bottomBar = {
                        NavigationBar {
                            NavigationBarItem(
                                selected = tab == 0,
                                onClick = { tab = 0 },
                                icon = { Text("♪") },
                                label = { Text(stringResource(R.string.tab_practice)) },
                            )
                            NavigationBarItem(
                                selected = tab == 1,
                                onClick = { tab = 1 },
                                icon = { Text("⎍") },
                                label = { Text(stringResource(R.string.tab_connection)) },
                            )
                        }
                    },
                ) { padding ->
                    Box(Modifier.padding(padding)) {
                        val stableSong = remember { song }
                        when (tab) {
                            0 -> PracticeScreen(stableSong, midi)
                            else -> ConnectionScreen(midi)
                        }
                    }
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        midi.start()
    }

    override fun onStop() {
        midi.stop()
        super.onStop()
    }
}
