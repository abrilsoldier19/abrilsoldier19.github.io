// turtle-bridge.js
export const TURTLE_MODULE_CODE = `
import math
import js

class Turtle:
    def __init__(self):
        self.x = 0.0
        self.y = 0.0
        self.angle = 0.0
        self.pen = True
        self._color = "#e024ff"
        self._width = 2

    def forward(self, dist):
        rad = math.radians(self.angle)
        nx = self.x + dist * math.cos(rad)
        ny = self.y + dist * math.sin(rad)
        if self.pen:
            js._turtleBridge.push(js.Object.fromEntries([
                ["type", "line"], ["x1", self.x], ["y1", self.y],
                ["x2", nx], ["y2", ny], ["color", self._color], ["width", self._width]
            ]))
        self.x, self.y = nx, ny

    fd = forward
    def backward(self, dist): self.forward(-dist)
    bk = backward
    back = backward
    def right(self, deg): self.angle = (self.angle - deg) % 360
    rt = right
    def left(self, deg): self.angle = (self.angle + deg) % 360
    lt = left
    def goto(self, x, y=None):
        if y is None and isinstance(x, (tuple, list)):
            x, y = x[0], x[1]
        if self.pen:
            js._turtleBridge.push(js.Object.fromEntries([
                ["type", "line"], ["x1", self.x], ["y1", self.y],
                ["x2", float(x)], ["y2", float(y)], ["color", self._color], ["width", self._width]
            ]))
        self.x, self.y = float(x), float(y)
    setpos = goto
    setposition = goto
    def penup(self): self.pen = False
    pu = penup
    up = penup
    def pendown(self): self.pen = True
    pd = pendown
    down = pendown
    def color(self, c): self._color = str(c)
    pencolor = color
    def pensize(self, w): self._width = float(w)
    width = pensize
    def circle(self, radius, extent=360, steps=48):
        step_angle = extent / steps
        step_len = 2 * math.pi * abs(radius) * (abs(extent) / 360) / steps
        turn = self.left if radius >= 0 else self.right
        for _ in range(steps):
            self.forward(step_len)
            turn(step_angle)
    def dot(self, size=5, color=None):
        js._turtleBridge.push(js.Object.fromEntries([
            ["type", "dot"], ["x", self.x], ["y", self.y],
            ["size", size], ["color", color or self._color]
        ]))
    def speed(self, s): pass
    def clear(self):
        js._turtleBridge.push(js.Object.fromEntries([["type", "clear"]]))

_default_turtle = None
def _get_t():
    global _default_turtle
    if _default_turtle is None:
        _default_turtle = Turtle()
    return _default_turtle

def forward(d): _get_t().forward(d)
def backward(d): _get_t().backward(d)
def right(a): _get_t().right(a)
def left(a): _get_t().left(a)
def goto(x, y=None): _get_t().goto(x, y)
def penup(): _get_t().penup()
def pendown(): _get_t().pendown()
def color(c): _get_t().color(c)
def pensize(w): _get_t().pensize(w)
def circle(r, extent=360): _get_t().circle(r, extent)
def speed(s): pass
def done(): pass
`;

export function initTurtleBridge(turtleCanvas) {
  window._turtleBridge = {
    commands: [],
    reset() {
      this.commands = [];
      const ctx = turtleCanvas.getContext("2d");
      ctx.clearRect(0, 0, turtleCanvas.width, turtleCanvas.height);
      turtleCanvas.style.display = "none";
    },
    push(cmd) {
      this.commands.push(cmd);
    },
    render() {
      if (this.commands.length === 0) return;
      turtleCanvas.style.display = "block";
      const ctx = turtleCanvas.getContext("2d");
      const cx = turtleCanvas.width / 2;
      const cy = turtleCanvas.height / 2;
      ctx.clearRect(0, 0, turtleCanvas.width, turtleCanvas.height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const cmd of this.commands) {
        if (cmd.type === "line") {
          ctx.beginPath();
          ctx.strokeStyle = cmd.color;
          ctx.lineWidth = cmd.width;
          ctx.moveTo(cx + cmd.x1, cy - cmd.y1);
          ctx.lineTo(cx + cmd.x2, cy - cmd.y2);
          ctx.stroke();
        } else if (cmd.type === "dot") {
          ctx.beginPath();
          ctx.fillStyle = cmd.color;
          ctx.arc(cx + cmd.x, cy - cmd.y, cmd.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (cmd.type === "clear") {
          ctx.clearRect(0, 0, turtleCanvas.width, turtleCanvas.height);
        }
      }
    }
  };
}