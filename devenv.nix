{
  pkgs,
  lib,
  config,
  inputs,
  ...
}: let
  BASE_DIR = "/home/apl/Documentos/wired/tests/devenvs/local_ai";
  OLLAMA_DIR = "${BASE_DIR}/.ollama";
  OPENCODE_DIR = "${BASE_DIR}/.opencode";
in {
  env = {
    name = "ollama";
    DEVENV_HOME = "${OLLAMA_DIR}/data";
    OLLAMA_MODELS = "${OLLAMA_DIR}/models";
    OLLAMA_TMPDIR = "${OLLAMA_DIR}/tmp";
    OLLAMA_VULKAN = "1";
    OLLAMA_KEEP_ALIVE = "10m";
    OLLAMA_MAX_LOADED_MODELS = "1";
    OLLAMA_IGPU_ENABLE = true;
    OPENCODE_CONFIG_DIR = "${OPENCODE_DIR}";
    OPENCODE_CONFIG = "${OPENCODE_DIR}/config/opencode.json";
  };
  dotenv.enable = true;
  packages = with pkgs; [
    ollama-vulkan
    vulkan-tools
    opencode
  ];
  enterShell = ''
    echo "$(tput bold)Hello from $(tput setaf 93)$name!$(tput sgr0)"
  '';
  enterTest = ''
    echo "Running tests"
    git --version | grep --color=auto "${pkgs.git.version}"
  '';
}
