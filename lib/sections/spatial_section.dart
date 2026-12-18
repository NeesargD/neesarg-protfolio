import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_motion.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/motion_prefs.dart';
import '../core/utils/responsive.dart';
import '../widgets/reveal.dart';
import '../widgets/section_shell.dart';
import '../widgets/spatial_button.dart';

/// A window onto the 3D world. The picture is a real render of it; the frame,
/// the view and the words sit at different depths and shift with the pointer.
class SpatialSection extends StatelessWidget {
  const SpatialSection({super.key});

  @override
  Widget build(BuildContext context) => const SectionShell(
    verticalPadding: 60,
    child: Reveal(child: _SpatialWindow()),
  );
}

class _SpatialWindow extends StatefulWidget {
  const _SpatialWindow();

  @override
  State<_SpatialWindow> createState() => _SpatialWindowState();
}

class _SpatialWindowState extends State<_SpatialWindow> {
  /// Pointer position over the window, -1..1 on each axis.
  Offset _look = Offset.zero;

  void _aim(Offset local, Size size) => setState(
    () => _look = Offset(
      local.dx / size.width * 2 - 1,
      local.dy / size.height * 2 - 1,
    ),
  );

  @override
  Widget build(BuildContext context) {
    final isMobile = Responsive.isMobile(context);
    final still = MotionPrefs.reduced(context);
    final height = Responsive.value<double>(
      context,
      mobile: 560,
      tablet: 480,
      desktop: 580,
    );
    // The view behind the glass is always white, whichever theme is on.
    const ink = kLightPalette;

    return LayoutBuilder(
      builder: (context, box) {
        final size = Size(box.maxWidth, height);
        return MouseRegion(
          onHover: still ? null : (e) => _aim(e.localPosition, size),
          onExit: (_) => setState(() => _look = Offset.zero),
          child: TweenAnimationBuilder<Offset>(
            tween: Tween(end: _look),
            duration: AppMotion.medium,
            curve: AppMotion.soft,
            builder: (context, look, _) => Transform(
              alignment: Alignment.center,
              transform: Matrix4.identity()
                ..setEntry(3, 2, 0.0007)
                ..rotateX(-look.dy * 0.035)
                ..rotateY(look.dx * 0.05),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(isMobile ? 28 : 40),
                child: Container(
                  height: height,
                  width: double.infinity,
                  foregroundDecoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(isMobile ? 28 : 40),
                    border: Border.all(color: ink.line),
                  ),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Transform.translate(
                        offset:
                            look * -26 +
                            (isMobile ? const Offset(0, -20) : Offset.zero),
                        child: Transform.scale(
                          scale: 1.08,
                          child: Image.asset(
                            isMobile
                                ? 'assets/spatial/world_tall.jpg'
                                : 'assets/spatial/world.jpg',
                            filterQuality: FilterQuality.medium,
                            fit: BoxFit.cover,
                            alignment: Alignment(isMobile ? 0 : 0.2, 0),
                            semanticLabel:
                                'A red racing car on the grid under five red '
                                'start lights',
                          ),
                        ),
                      ),
                      DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: isMobile
                                ? Alignment.bottomCenter
                                : Alignment.centerLeft,
                            end: isMobile
                                ? Alignment.topCenter
                                : const Alignment(0.35, 0),
                            stops: isMobile
                                ? const [0.34, 0.66]
                                : const [0.66, 1],
                            colors: [
                              ink.background.withValues(alpha: 0.97),
                              ink.background.withValues(alpha: 0),
                            ],
                          ),
                        ),
                      ),
                      Transform.translate(
                        offset: look * 9,
                        child: Padding(
                          padding: EdgeInsets.all(isMobile ? 24 : 56),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              ConstrainedBox(
                                constraints: const BoxConstraints(
                                  maxWidth: 520,
                                ),
                                child: Text(
                                  'ONE LAP OF MY WORK',
                                  style: AppText.display(
                                    size: Responsive.value(
                                      context,
                                      mobile: 38,
                                      tablet: 52,
                                      desktop: 68,
                                    ),
                                    height: 1,
                                    color: ink.ink,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 18),
                              ConstrainedBox(
                                constraints: const BoxConstraints(
                                  maxWidth: 430,
                                ),
                                child: Text(
                                  'Five lights, then go. Pick the apps up, sort a storm of crash '
                                  'reports and untangle the code. It runs in '
                                  'this browser, in VR, and in AR on your '
                                  'own table.',
                                  style: AppText.sans(
                                    size: isMobile ? 16 : 17,
                                    height: 1.55,
                                    color: ink.muted,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 26),
                              const SpatialButton(
                                label: 'Step inside',
                                palette: kLightPalette,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
