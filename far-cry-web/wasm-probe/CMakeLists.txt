cmake_minimum_required(VERSION 3.20)
project(farcry_webgl2_probe C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)

add_executable(webgl2-probe main.c)
set_target_properties(webgl2-probe PROPERTIES SUFFIX ".html")

target_compile_options(webgl2-probe PRIVATE
  "-sUSE_SDL=3"
  "-sFULL_ES3=1"
)

target_link_options(webgl2-probe PRIVATE
  "-sUSE_SDL=3"
  "-sMIN_WEBGL_VERSION=2"
  "-sMAX_WEBGL_VERSION=2"
  "-sFULL_ES3=1"
  "-sALLOW_MEMORY_GROWTH=1"
  "-sASSERTIONS=1"
)
