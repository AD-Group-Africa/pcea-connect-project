package ke.pcea.connect

import com.sun.net.httpserver.HttpServer
import java.net.InetAddress
import java.net.InetSocketAddress

/**
 * A stand-in for getbible.net used by the tests. It serves saved copies of the
 * provider's responses from `src/test/resources/bible-fixtures`, with the same
 * paths as the real API (`/translations.json`, `/{translation}/{book}/{chapter}.json`).
 * A path with no saved copy returns 404, as the real API does.
 *
 * One server is started for the whole test run, on a free local port.
 */
object FakeBibleProvider {

    private val server: HttpServer by lazy {
        HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).apply {
            createContext("/") { exchange ->
                val path = exchange.requestURI.path.trimStart('/')
                val body = if (path.contains("..")) null
                    else FakeBibleProvider::class.java.getResourceAsStream("/bible-fixtures/$path")?.use { it.readBytes() }
                exchange.responseHeaders.add("Content-Type", "application/json")
                if (body == null) {
                    exchange.sendResponseHeaders(404, -1)
                } else {
                    exchange.sendResponseHeaders(200, body.size.toLong())
                    exchange.responseBody.use { it.write(body) }
                }
                exchange.close()
            }
            useDaemonThreads()
            start()
        }
    }

    /** Daemon threads, so the server never keeps the test JVM running. */
    private fun HttpServer.useDaemonThreads() {
        executor = java.util.concurrent.Executors.newCachedThreadPool { r -> Thread(r, "fake-bible").apply { isDaemon = true } }
    }

    val baseUrl: String get() = "http://127.0.0.1:${server.address.port}"
}
