// Says how many bytes a box takes, and of them its layout results and each size kept in those.
#include <cstdio>
#include <yoga/node/Node.h>

int main() {
  using namespace facebook::yoga;
  std::printf("%zu bytes a box, %zu of them its layout results, %zu each size kept there\n", sizeof(Node), sizeof(LayoutResults),
      sizeof(CachedMeasurement));
}
