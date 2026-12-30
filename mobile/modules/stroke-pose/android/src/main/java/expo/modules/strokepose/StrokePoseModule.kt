package expo.modules.strokepose

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.util.Log
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.core.Delegate
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.poselandmarker.PoseLandmarker
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

private const val MODEL = "pose_landmarker_full.task"

/** A swing takes about a third of a second: 15 pictures a second catch it, 12 still do. */
private const val FPS = 15.0
private const val MIN_FPS = 12.0
private const val MAX_FRAMES = 110

/** Longest side of the pictures given to the model. */
private const val FRAME_SIDE = 640
private const val STILL_SIDE = 720

private class UnreadableVideo(cause: Throwable? = null) : CodedException("ERR_VIDEO", "The video could not be read", cause)
private class ModelFailed(cause: Throwable) : CodedException("ERR_MODEL", "The pose model could not run: ${cause.message}", cause)
private class Cancelled : CodedException("ERR_CANCELLED", "Cancelled", null)

/** Finds the player's body in a clip, on the phone. No picture and no result is sent anywhere. */
class StrokePoseModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  /** Goes up with every analysis and every cancel; an analysis whose number is old stops. */
  private val turn = AtomicInteger(0)

  override fun definition() = ModuleDefinition {
    Name("StrokePose")

    Events("onProgress")

    AsyncFunction("track") Coroutine { uri: String -> withContext(Dispatchers.Default) { logged { track(uri) } } }

    AsyncFunction("stills") Coroutine { uri: String, times: List<Double> -> withContext(Dispatchers.IO) { stills(uri, times) } }

    Function("cancel") { turn.incrementAndGet() }

    OnDestroy { turn.incrementAndGet() }
  }

  /** The screen only says that the analysis stopped; the reason goes to the phone's own log. */
  private suspend fun <T> logged(work: suspend () -> T): T = try {
    work()
  } catch (e: Throwable) {
    if (e !is Cancelled) Log.w("StrokePose", "Analysis stopped", e)
    throw e
  }

  private fun open(uri: String): MediaMetadataRetriever {
    val video = MediaMetadataRetriever()
    try {
      video.setDataSource(context, Uri.parse(uri))
      return video
    } catch (e: RuntimeException) {
      video.release()
      throw UnreadableVideo(e)
    }
  }

  /**
   * The picture at exactly this moment. OPTION_CLOSEST matters: the "sync" options only return
   * the video's key frames, about one a second, and a whole stroke fits between two of those.
   */
  private fun MediaMetadataRetriever.frameAt(us: Long, side: Int): Bitmap? = try {
    val frame = if (Build.VERSION.SDK_INT >= 27) {
      getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST, side, side)
    } else {
      getFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST)?.let { full ->
        val k = side.toFloat() / max(full.width, full.height)
        if (k >= 1) full else Bitmap.createScaledBitmap(full, (full.width * k).roundToInt(), (full.height * k).roundToInt(), true)
      }
    }
    if (frame == null || frame.config == Bitmap.Config.ARGB_8888) frame else frame.copy(Bitmap.Config.ARGB_8888, false)
  } catch (e: RuntimeException) {
    null
  }

  private fun loadModel(): PoseLandmarker = try {
    val bytes = context.assets.open(MODEL).use { it.readBytes() }
    val buffer = ByteBuffer.allocateDirect(bytes.size).put(bytes).apply { rewind() }
    val base = BaseOptions.builder().setModelAssetBuffer(buffer).setDelegate(Delegate.CPU).build()
    // Every picture on its own: following from picture to picture smears a fast arm.
    val options = PoseLandmarker.PoseLandmarkerOptions.builder().setBaseOptions(base).setRunningMode(RunningMode.IMAGE).setNumPoses(1).build()
    PoseLandmarker.createFromOptions(context, options)
  } catch (e: Throwable) {
    throw ModelFailed(e)
  }

  private suspend fun track(uri: String): List<Map<String, Any?>> = coroutineScope {
    val mine = turn.incrementAndGet()
    val duration = open(uri).let { video ->
      try {
        video.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull()?.div(1000.0) ?: throw UnreadableVideo()
      } finally {
        video.release()
      }
    }
    if (duration <= 0) throw UnreadableVideo()
    val fps = (MAX_FRAMES / duration).coerceIn(MIN_FPS, FPS)
    val count = min(MAX_FRAMES, max(1, (duration * fps).toInt()))
    // A clip too long for that many pictures is read around its middle.
    val from = max(0.0, (duration - count / fps) / 2)

    val model = loadModel()
    try {
      val one = Mutex()
      val done = AtomicInteger(0)
      val read = AtomicInteger(0)
      val found = arrayOfNulls<List<Double>>(count)
      // Reading a picture takes longer than finding the body in it, so two readers work side by side.
      val half = (count + 1) / 2
      listOf(0 until half, half until count).map { part ->
        async(Dispatchers.IO) {
          val video = open(uri)
          try {
            for (i in part) {
              if (turn.get() != mine) throw Cancelled()
              val picture = video.frameAt(((from + i / fps) * 1_000_000).toLong(), FRAME_SIDE)
              if (picture != null) {
                read.incrementAndGet()
                found[i] = one.withLock { find(model, picture) }
                picture.recycle()
              }
              sendEvent("onProgress", mapOf("done" to done.incrementAndGet(), "total" to count))
            }
          } finally {
            video.release()
          }
        }
      }.awaitAll()
      // With most pictures missing, "no stroke" would be a guess about a clip nobody has seen.
      if (read.get() * 2 < count) throw UnreadableVideo()
      found.mapIndexed { i, lm -> mapOf("t" to from + i / fps, "lm" to lm) }
    } finally {
      model.close()
    }
  }

  /** Six numbers for each of the 33 body points: picture x, y, body x, y, z in metres, and how surely it is seen. */
  private fun find(model: PoseLandmarker, picture: Bitmap): List<Double>? {
    val result = try {
      model.detect(BitmapImageBuilder(picture).build())
    } catch (e: RuntimeException) {
      throw ModelFailed(e)
    }
    val flat = result.landmarks().firstOrNull() ?: return null
    val world = result.worldLandmarks().firstOrNull() ?: return null
    val out = ArrayList<Double>(flat.size * 6)
    for (i in flat.indices) {
      out.add(flat[i].x().toDouble())
      out.add(flat[i].y().toDouble())
      out.add(world[i].x().toDouble())
      out.add(world[i].y().toDouble())
      out.add(world[i].z().toDouble())
      out.add(flat[i].visibility().orElse(0f).toDouble())
    }
    return out
  }

  /** Pictures from the given moments, saved in the app's cache for the result screen. */
  private fun stills(uri: String, times: List<Double>): List<Map<String, Any?>> {
    val folder = File(context.cacheDir, "StrokePose").apply { mkdirs() }
    // Only the last result shows pictures, so the older ones can go.
    folder.listFiles()?.forEach { it.delete() }
    val video = open(uri)
    try {
      return times.mapIndexedNotNull { i, t ->
        val picture = video.frameAt((t * 1_000_000).toLong(), STILL_SIDE) ?: return@mapIndexedNotNull null
        val file = File(folder, "${System.currentTimeMillis()}-$i.jpg")
        FileOutputStream(file).use { picture.compress(Bitmap.CompressFormat.JPEG, 82, it) }
        mapOf("t" to t, "uri" to Uri.fromFile(file).toString(), "width" to picture.width, "height" to picture.height)
      }
    } finally {
      video.release()
    }
  }
}
