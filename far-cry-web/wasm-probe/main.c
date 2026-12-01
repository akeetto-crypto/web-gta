#include <SDL3/SDL.h>
#include <GLES3/gl3.h>
#include <emscripten.h>
#include <stdio.h>

static SDL_Window *window_handle;
static SDL_GLContext gl_context;

static void frame(void)
{
    SDL_Event event;
    while (SDL_PollEvent(&event)) {
        if (event.type == SDL_EVENT_QUIT) {
            emscripten_cancel_main_loop();
            return;
        }
    }

    int width = 0, height = 0;
    SDL_GetWindowSizeInPixels(window_handle, &width, &height);
    glViewport(0, 0, width, height);

    glClearColor(0.025f, 0.12f, 0.18f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);

    SDL_GL_SwapWindow(window_handle);
}

int main(void)
{
    if (!SDL_Init(SDL_INIT_VIDEO)) {
        SDL_Log("SDL_Init failed: %s", SDL_GetError());
        return 1;
    }

    SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_ES);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 3);
    SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 0);
    SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);
    SDL_GL_SetAttribute(SDL_GL_DEPTH_SIZE, 24);

    window_handle = SDL_CreateWindow(
        "Far Cry WebAssembly — WebGL 2 probe",
        960,
        540,
        SDL_WINDOW_OPENGL | SDL_WINDOW_RESIZABLE
    );
    if (!window_handle) {
        SDL_Log("SDL_CreateWindow failed: %s", SDL_GetError());
        return 2;
    }

    gl_context = SDL_GL_CreateContext(window_handle);
    if (!gl_context) {
        SDL_Log("SDL_GL_CreateContext failed: %s", SDL_GetError());
        return 3;
    }

    SDL_GL_SetSwapInterval(1);
    SDL_Log("GL_VERSION: %s", glGetString(GL_VERSION));
    SDL_Log("GL_RENDERER: %s", glGetString(GL_RENDERER));

    emscripten_set_main_loop(frame, 0, 1);
    return 0;
}
