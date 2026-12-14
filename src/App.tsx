import React, { lazy, useEffect } from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
const queryClient = new QueryClient();
const ReactQueryDevtoolsProduction = React.lazy(() =>
  import("@tanstack/react-query-devtools/build/modern/production.js").then(
    (d) => ({
      default: d.ReactQueryDevtools,
    })
  )
);

import { createGlobalStyle, ThemeProvider } from "styled-components";
import { lightTheme, darkTheme } from "@/themes/Themes";
import Worklist from "./pages/Worklist";
import RootLayout from "./component/RootLayout.tsx";
import useColorStore from "./store/ColorStore.ts";
import { message } from "antd";
import useStore from "./store/store.ts";

const DemoWorklist = lazy(() => import("./pages/DemoWorklist"));
const Upload = lazy(() => import("./pages/Upload"));
const Organizations = lazy(() => import("./pages/Organizations"));
const Transactions = lazy(() => import("./pages/Transactions"));

const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <RootLayout />,
      children: [
        {
          path: "/",
          element: <Navigate to="/worklist" replace />,
        },
        {
          path: "/demo",
          element: <DemoWorklist />,
        },
        {
          path: "/worklist",
          element: <Worklist />,
        },
        {
          path: "/upload",
          element: <Upload />,
        },
        {
          path: "/transactions",
          element: <Transactions />,
        },
        {
          path: "/admin",
          element: <Organizations />,
        },
        {
          path: "*",
          element: <Navigate to="/worklist" replace />,
        },
      ],
    },
  ],
  { basename: import.meta.env.VITE_WEB_BASE_PATH }
);

const GlobalStyle = createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  li {
    list-style: none;
  }

  a {
    text-decoration: none;
  }

  button {
    cursor: pointer;
  }

  body {
    color: black;
  }

/*
Main Scrollbar
*/
::-webkit-scrollbar{
    width: 0.5em;
}
 
/*
Vertical Scrollbar (RIGHT SIDE)
*/
::-webkit-scrollbar-track:vertical {
  background-color: #2c3340;
}
::-webkit-scrollbar-track-piece {
  background-color: #171d25;
}

/*
Horizontal Scrollbar (BOTTOM SIDE)
*/
::-webkit-scrollbar-track:horizontal {
  background: -webkit-linear-gradient(180deg, #171d25, #171d25, #171d25, #171d25, #9eaabe, #9eaabe, #9eaabe, #171d25, #171d25, #171d25);
  /* border-radius: 10px; */
} 

/*
Scrollbar Thumb
*/
::-webkit-scrollbar-thumb {
  background: #3f4859;
  border-radius: 3px;
  overflow: hidden;
}
::-webkit-scrollbar-thumb:hover {
background: #2c3340;
}
`;

function App() {
  const { isDarkMode, toggleDarkMode, isCollapsed, toggleSidebar } =
    useColorStore();
  const [showDevtools, setShowDevtools] = React.useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  const {
    isDeidentify,
    setIsDeidentify,
    setIsDeidentifying,
    deidentifyOptions,
    setDeidentifiedFiles,
    setMessageAPI,
    uploadSeriesList,
  } = useStore();

  React.useEffect(() => {
    // @ts-expect-error 이 코드는 개발 도구를 토글하기 위한 것으로 타입 체크를 무시합니다
    window.toggleDevtools = () => setShowDevtools((old) => !old);
  }, []);

  useEffect(() => {
    if (messageApi) setMessageAPI(messageApi);
  }, [messageApi]);

  useEffect(() => {
    if (!uploadSeriesList.length || !isDeidentify) {
      setDeidentifiedFiles({});
      setIsDeidentifying(false);
      return;
    }
    let cancelled = false;
    setIsDeidentifying(true);
    setDeidentifiedFiles({});
    (async () => {
      try {
        const [
          { default: DICOMDeidentifierService },
          { df },
          { Tag, CleanDescOption, RetainSafePrivateOption },
        ] = await Promise.all([
          import("@/features/Upload/services/DICOMDeidentifierService.ts"),
          import("@/features/Upload/services/UploadService.tsx"),
          import("@umessen/dicom-deidentifier"),
        ]);
        const colIndex = df.$columns.reduce(
          (a, v, i) => ({ ...a, [v]: i }),
          {}
        );
        const _deidentifiedFiles = {};
        const _deidentifyOptions = { ...deidentifyOptions };
        _deidentifyOptions.dummies = {
          default: "Anonymized",
          lookup: {
            // [Tag.forName("PatientName")]: "ClariPi",
          },
        };
        if (deidentifyOptions.profileOptions.includes(CleanDescOption)) {
          _deidentifyOptions.keep = [
            Tag.forName("StudyDescription"),
            Tag.forName("SeriesDescription"),
          ];
        }
        if (
          deidentifyOptions.profileOptions.includes(RetainSafePrivateOption)
        ) {
          _deidentifyOptions.specialHandlers = [
            (element, options) => {
              if (Number(element.tag.slice(0, 4)) % 2 === 1) {
                return element;
              }
            },
          ];
        }
        const deidentifierService = new DICOMDeidentifierService(
          _deidentifyOptions
        );
        if (cancelled) return;
        const rows = df.$data;
        let nextRow = 0;
        const processFiles = async () => {
          while (!cancelled && nextRow < rows.length) {
            const row = rows[nextRow++];
            const deidFile = await deidentifierService.deidentify(row[colIndex["file"]]);
            _deidentifiedFiles[row[colIndex["SOPInstanceUID"]]] = deidFile;
          }
        };
        // Bound the number of whole-file buffers in flight.
        await Promise.all(Array.from({ length: Math.min(4, rows.length) }, processFiles));
        if (!cancelled) {
          setDeidentifiedFiles(_deidentifiedFiles);
          setIsDeidentifying(false);
        }
      } catch (e) {
        if (cancelled) return;
        cancelled = true;
        console.log(e);
        messageApi.error(
          "Deidentification failed. This may be due to invalid DICOM files.",
          5
        );
        setIsDeidentifying(false);
        setIsDeidentify(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uploadSeriesList, deidentifyOptions, isDeidentify]);

  const theme = {
    ...(isDarkMode ? darkTheme : lightTheme),
    collapsed: isCollapsed, // collapsed 상태를 theme에 포함
  };

  return (
    <>
      <QueryClientProvider client={queryClient}>
        <GlobalStyle />
        <ThemeProvider theme={theme}>
          <RouterProvider router={router} />
          <ReactQueryDevtools
            initialIsOpen={!(import.meta.env.DEV && import.meta.env.VITE_WORKLIST_MOCK === "true")}
          />
          {showDevtools && (
            <React.Suspense fallback={null}>
              <ReactQueryDevtoolsProduction />
            </React.Suspense>
          )}
        </ThemeProvider>
        {contextHolder}
      </QueryClientProvider>
    </>
  );
}

export default App;
