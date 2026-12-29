import { ImageManipulator } from "expo-image-manipulator";
import { launchImageLibraryAsync, type ImagePickerResult } from "expo-image-picker";

import { JPEG_DATA_PREFIX } from "../../cover/cover";
import { pickCoverImage } from "./pickCoverImage";

jest.mock("expo-image-picker", () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock("expo-image-manipulator", () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: "jpeg" },
}));

const launchPicker = jest.mocked(launchImageLibraryAsync);
const manipulate = jest.mocked(ImageManipulator.manipulate);

/** A picker result with one image of the given size. */
function pickedImage(width: number, height: number): ImagePickerResult {
  return { canceled: false, assets: [{ uri: "file:///photo.jpg", width, height }] };
}

type FakeContext = { crop: jest.Mock; resize: jest.Mock; renderAsync: jest.Mock };

/** A manipulator that records the crop and resize it gets, and saves `base64`. */
function fakeManipulator(base64: string | undefined): FakeContext {
  const context: FakeContext = {
    crop: jest.fn(() => context),
    resize: jest.fn(() => context),
    renderAsync: jest.fn(async () => ({
      saveAsync: async () => ({ uri: "", width: 0, height: 0, base64 }),
    })),
  };
  manipulate.mockReturnValue(context as unknown as ReturnType<typeof ImageManipulator.manipulate>);
  return context;
}

describe("pickCoverImage", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("crops the centre of the picked image to the cover and gives it as a JPEG data URI", async () => {
    // arrange
    launchPicker.mockResolvedValue(pickedImage(4000, 1000));
    const context = fakeManipulator("AAAA");

    // act
    const result = await pickCoverImage();

    // assert
    expect(manipulate).toHaveBeenCalledWith("file:///photo.jpg");
    expect(context.crop).toHaveBeenCalledWith({
      originX: 1111,
      originY: 0,
      width: 1778,
      height: 1000,
    });
    expect(context.resize).toHaveBeenCalledWith({ width: 1280, height: 720 });
    expect(result).toEqual({ kind: "picked", image: `${JPEG_DATA_PREFIX}AAAA` });
  });

  it.each<[string, () => void, Awaited<ReturnType<typeof pickCoverImage>>]>([
    [
      "cancelled when the user closes the picker",
      () => launchPicker.mockResolvedValue({ canceled: true, assets: null }),
      { kind: "cancelled" },
    ],
    [
      "failed when the image has no size",
      () => launchPicker.mockResolvedValue(pickedImage(0, 0)),
      { kind: "failed" },
    ],
    [
      "failed when the picker throws",
      () => launchPicker.mockRejectedValue(new Error("no access")),
      { kind: "failed" },
    ],
    [
      "failed when the image is saved without its data",
      () => {
        launchPicker.mockResolvedValue(pickedImage(1920, 1080));
        fakeManipulator(undefined);
      },
      { kind: "failed" },
    ],
  ])("ends %s", async (_case, arrange, expected) => {
    // arrange
    arrange();

    // act
    const result = await pickCoverImage();

    // assert
    expect(result).toEqual(expected);
  });
});
