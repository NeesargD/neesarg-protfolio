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
    final height =
        Responsive.value<double>(context, mobile: 500, tablet: 480, desktop: 580);
    // The view behind the glass is always night, whichever theme is on.
    const ink = kDarkPalette;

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
                child: SizedBox(
                  height: height,
                  width: double.infinity,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Transform.translate(
                        offset: look * -26 +
                            Offset(isMobile ? 0 : size.width * 0.1, 0),
                        child: Transform.scale(
                          scale: isMobile ? 1.12 : 1.3,
                          child: Image.asset(
                            'assets/spatial/storm.jpg',
                            fit: BoxFit.cover,
                            alignment: const Alignment(0.2, 0),
                            semanticLabel:
                                'A tornado of glowing points over dark water, '
                                'labelled 5.3M',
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
                            stops: isMobile ? const [0.3, 0.8] : null,
                            colors: [
                              ink.background.withValues(alpha: 0.92),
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
                                constraints:
                                    const BoxConstraints(maxWidth: 520),
                                child: Text(
                                  'The same work, as a place.',
                                  style: AppText.display(
                                    size: Responsive.value(context,
                                        mobile: 38, tablet: 52, desktop: 68),
                                    height: 1,
                                    letterSpacing: -1.5,
                                    color: ink.ink,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 18),
                              ConstrainedBox(
                                constraints:
                                    const BoxConstraints(maxWidth: 430),
                                child: Text(
                                  'Pick the apps up. Sort 5.3 million crash '
                                  'reports. Untangle 26 modules. It runs in '
                                  'this browser, in VR, and in AR on your '
                                  'own table.',
                                  style: AppText.sans(
                                    size: isMobile ? 15 : 17,
                                    height: 1.55,
                                    color: const Color(0xFFD8D1C6),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 26),
                              const SpatialButton(label: 'Step inside'),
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
